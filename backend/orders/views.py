from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.permissions import IsCustomer, IsAdminOrSalesRep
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
