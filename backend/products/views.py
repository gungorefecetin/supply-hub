from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from django.db.models import Count, Q

from accounts.permissions import IsAdmin
from .models import Category, Product
from .serializers import (
    CategorySerializer,
    ProductListSerializer,
    ProductDetailSerializer,
    ProductWriteSerializer,
)


class StandardPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = 'page_size'
    max_page_size = 100


# ── Categories ──────────────────────────────────────────────

class CategoryListView(generics.ListAPIView):
    serializer_class = CategorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Category.objects.annotate(
            product_count=Count('products', filter=Q(products__is_active=True))
        )


# ── Products ────────────────────────────────────────────────

class ProductListView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = StandardPagination

    def get_queryset(self):
        qs = Product.objects.select_related('category')

        # Customers only see active products; admins see all
        if not (self.request.user.is_authenticated and self.request.user.role == 'admin'):
            qs = qs.filter(is_active=True)

        # Filter by category
        category = self.request.query_params.get('category')
        if category:
            qs = qs.filter(category_id=category)

        # Search by name or SKU
        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(sku__icontains=search))

        # Price range
        min_price = self.request.query_params.get('min_price')
        max_price = self.request.query_params.get('max_price')
        if min_price:
            qs = qs.filter(price_per_unit__gte=min_price)
        if max_price:
            qs = qs.filter(price_per_unit__lte=max_price)

        # Ordering
        ordering = self.request.query_params.get('ordering', '-created_at')
        allowed = {'name', '-name', 'price_per_unit', '-price_per_unit', 'created_at', '-created_at'}
        if ordering in allowed:
            qs = qs.order_by(ordering)

        return qs


class ProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductDetailSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'slug'

    def get_queryset(self):
        qs = Product.objects.select_related('category')
        if not (self.request.user.is_authenticated and self.request.user.role == 'admin'):
            qs = qs.filter(is_active=True)
        return qs


class ProductCreateView(generics.CreateAPIView):
    serializer_class = ProductWriteSerializer
    permission_classes = [IsAdmin]
    queryset = Product.objects.all()


class ProductUpdateView(generics.UpdateAPIView):
    serializer_class = ProductWriteSerializer
    permission_classes = [IsAdmin]
    queryset = Product.objects.all()


class ProductDeleteView(generics.UpdateAPIView):
    """Soft-delete: sets is_active=False."""
    permission_classes = [IsAdmin]
    queryset = Product.objects.all()

    def update(self, request, *args, **kwargs):
        product = self.get_object()
        product.is_active = False
        product.save(update_fields=['is_active'])
        return Response(status=status.HTTP_204_NO_CONTENT)
