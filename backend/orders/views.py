from django.db.models import Count, Sum, Max
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsCustomer, IsAdminOrSalesRep, IsSalesRep
from .models import Order
from .serializers import (
    OrderListSerializer,
    OrderDetailSerializer,
    OrderCreateSerializer,
    OrderStatusUpdateSerializer,
)


class OrderListView(generics.ListAPIView):
    """GET /api/orders/ — scoped by role."""
    serializer_class = OrderListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Order.objects.select_related('customer').prefetch_related('items')

        if user.role == 'customer':
            return qs.filter(customer=user)
        elif user.role == 'sales_rep':
            return qs.filter(sales_rep=user)
        # admin sees all
        return qs


class OrderCreateView(generics.CreateAPIView):
    """POST /api/orders/ — customer only."""
    serializer_class = OrderCreateSerializer
    permission_classes = [IsCustomer]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        return Response(
            OrderDetailSerializer(order).data,
            status=status.HTTP_201_CREATED,
        )


class OrderDetailView(generics.RetrieveAPIView):
    """GET /api/orders/{id}/ — scoped by role."""
    serializer_class = OrderDetailSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = Order.objects.select_related('customer', 'sales_rep').prefetch_related('items__product')

        if user.role == 'customer':
            return qs.filter(customer=user)
        elif user.role == 'sales_rep':
            return qs.filter(sales_rep=user)
        return qs


class OrderStatusUpdateView(generics.GenericAPIView):
    """PATCH /api/orders/{id}/status/ — admin or sales rep."""
    permission_classes = [IsAdminOrSalesRep]

    def get_queryset(self):
        user = self.request.user
        qs = Order.objects.all()
        if user.role == 'sales_rep':
            return qs.filter(sales_rep=user)
        return qs

    def patch(self, request, *args, **kwargs):
        order = self.get_object()
        serializer = OrderStatusUpdateSerializer(
            data=request.data,
            context={'order': order},
        )
        serializer.is_valid(raise_exception=True)

        order.status = serializer.validated_data['status']
        order.save(update_fields=['status', 'updated_at'])

        return Response(OrderDetailSerializer(order).data)


class SalesRepCustomerListView(APIView):
    """GET /api/orders/customers/ — sales rep's assigned customers with stats."""
    permission_classes = [IsSalesRep]

    def get(self, request):
        customers = (
            User.objects
            .filter(role='customer', assigned_sales_rep=request.user)
            .annotate(
                order_count=Count('orders'),
                total_spent=Sum('orders__total_amount'),
                last_order_date=Max('orders__created_at'),
            )
            .values(
                'id', 'email', 'first_name', 'last_name',
                'order_count', 'total_spent', 'last_order_date',
            )
            .order_by('first_name')
        )
        # Coerce None to 0 for customers with no orders
        result = []
        for c in customers:
            c['total_spent'] = c['total_spent'] or 0
            result.append(c)
        return Response(result)
