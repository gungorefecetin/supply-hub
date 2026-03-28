from datetime import timedelta
from decimal import Decimal

from django.db.models import Count, Sum, Q, F
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework.generics import ListAPIView, UpdateAPIView
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .permissions import IsAdmin
from .admin_serializers import UserListSerializer, UserUpdateSerializer
from orders.models import Order, OrderItem
from products.models import Product


class DashboardView(APIView):
    """GET /api/admin/dashboard/ — single aggregation endpoint."""
    permission_classes = [IsAdmin]

    def get(self, request):
        now = timezone.now()

        # --- Order stats ---
        orders_qs = Order.objects.all()
        total_orders = orders_qs.count()
        total_revenue = (
            orders_qs
            .exclude(status='cancelled')
            .aggregate(total=Sum('total_amount'))['total']
        ) or Decimal('0')

        orders_by_status = dict(
            orders_qs
            .values_list('status')
            .annotate(count=Count('id'))
            .values_list('status', 'count')
        )

        # --- Recent orders ---
        recent_orders = list(
            orders_qs
            .select_related('customer')
            .order_by('-created_at')[:5]
            .values(
                'id', 'order_number', 'status', 'total_amount', 'created_at',
                customer_first=F('customer__first_name'),
                customer_last=F('customer__last_name'),
            )
        )
        for o in recent_orders:
            o['customer_name'] = f"{o.pop('customer_first')} {o.pop('customer_last')}"

        # --- Low stock ---
        low_stock_qs = Product.objects.filter(
            is_active=True,
            stock_quantity__lte=F('low_stock_threshold'),
        )
        low_stock_products = list(
            low_stock_qs.values('id', 'name', 'sku', 'stock_quantity', 'low_stock_threshold')[:10]
        )

        # --- Monthly revenue (last 6 months) ---
        six_months_ago = now - timedelta(days=180)
        monthly_revenue = list(
            orders_qs
            .exclude(status='cancelled')
            .filter(created_at__gte=six_months_ago)
            .annotate(month=TruncMonth('created_at'))
            .values('month')
            .annotate(revenue=Sum('total_amount'), count=Count('id'))
            .order_by('month')
        )
        for m in monthly_revenue:
            m['month'] = m['month'].strftime('%Y-%m')

        # --- Top products by quantity sold ---
        top_products = list(
            OrderItem.objects
            .filter(order__status__in=['confirmed', 'processing', 'shipped', 'delivered'])
            .values('product__id', 'product__name')
            .annotate(total_qty=Sum('quantity'), total_revenue=Sum('line_total'))
            .order_by('-total_qty')[:5]
        )
        top_products = [
            {
                'id': p['product__id'],
                'name': p['product__name'],
                'total_qty': p['total_qty'],
                'total_revenue': p['total_revenue'],
            }
            for p in top_products
        ]

        # --- New customers this month ---
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        new_customers = User.objects.filter(role='customer', created_at__gte=month_start).count()

        return Response({
            'total_orders': total_orders,
            'total_revenue': total_revenue,
            'orders_by_status': orders_by_status,
            'recent_orders': recent_orders,
            'low_stock_products': low_stock_products,
            'low_stock_count': low_stock_qs.count(),
            'monthly_revenue': monthly_revenue,
            'top_products': top_products,
            'new_customers': new_customers,
        })


class UserListView(ListAPIView):
    """GET /api/admin/users/ — list all users."""
    permission_classes = [IsAdmin]
    serializer_class = UserListSerializer
    queryset = User.objects.select_related('assigned_sales_rep').order_by('-created_at')


class UserUpdateView(UpdateAPIView):
    """PATCH /api/admin/users/{id}/ — update role or sales rep assignment."""
    permission_classes = [IsAdmin]
    serializer_class = UserUpdateSerializer
    queryset = User.objects.all()
    http_method_names = ['patch']


class SalesRepListView(ListAPIView):
    """GET /api/admin/sales-reps/ — list sales reps for dropdown."""
    permission_classes = [IsAdmin]
    serializer_class = UserListSerializer
    queryset = User.objects.filter(role='sales_rep').order_by('first_name')
