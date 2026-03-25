from decimal import Decimal
from rest_framework import serializers
from django.db import transaction

from products.models import Product
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    product_sku = serializers.CharField(source='product.sku', read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            'id', 'product', 'product_name', 'product_sku',
            'quantity', 'unit_price', 'line_total',
        ]
        read_only_fields = fields


class OrderListSerializer(serializers.ModelSerializer):
    item_count = serializers.IntegerField(source='items.count', read_only=True)
    customer_name = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'status', 'total_amount',
            'item_count', 'customer_name', 'created_at',
        ]

    def get_customer_name(self, obj):
        return f'{obj.customer.first_name} {obj.customer.last_name}'


class OrderDetailSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    customer_name = serializers.SerializerMethodField()
    sales_rep_name = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'customer', 'customer_name',
            'sales_rep', 'sales_rep_name', 'status', 'total_amount',
            'notes', 'items', 'created_at', 'updated_at',
        ]

    def get_customer_name(self, obj):
        return f'{obj.customer.first_name} {obj.customer.last_name}'

    def get_sales_rep_name(self, obj):
        if obj.sales_rep:
            return f'{obj.sales_rep.first_name} {obj.sales_rep.last_name}'
        return None


# --- Write serializers ---

class OrderItemCreateSerializer(serializers.Serializer):
    product_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    items = OrderItemCreateSerializer(many=True)
    notes = serializers.CharField(required=False, allow_blank=True, default='')

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError('At least one item is required.')
        return value

    def create(self, validated_data):
        user = self.context['request'].user
        items_data = validated_data['items']
        notes = validated_data.get('notes', '')

        product_ids = [item['product_id'] for item in items_data]

        with transaction.atomic():
            # Lock products to prevent race conditions on stock
            products = {
                p.id: p
                for p in Product.objects.select_for_update().filter(
                    id__in=product_ids, is_active=True
                )
            }

            # Validate all products exist and have sufficient stock
            errors = []
            for item in items_data:
                product = products.get(item['product_id'])
                if not product:
                    errors.append(f"Product {item['product_id']} not found or inactive.")
                elif item['quantity'] > product.stock_quantity:
                    errors.append(
                        f"Insufficient stock for {product.name}. "
                        f"Available: {product.stock_quantity}, requested: {item['quantity']}."
                    )
            if errors:
                raise serializers.ValidationError({'items': errors})

            # Create order
            order = Order.objects.create(
                customer=user,
                sales_rep=user.assigned_sales_rep,
                notes=notes,
            )

            # Create items and decrement stock
            total = Decimal('0')
            order_items = []
            for item in items_data:
                product = products[item['product_id']]
                unit_price = product.price_per_unit
                line_total = unit_price * item['quantity']
                total += line_total

                order_items.append(OrderItem(
                    order=order,
                    product=product,
                    quantity=item['quantity'],
                    unit_price=unit_price,
                    line_total=line_total,
                ))

                product.stock_quantity -= item['quantity']
                product.save(update_fields=['stock_quantity'])

            OrderItem.objects.bulk_create(order_items)

            order.total_amount = total
            order.save(update_fields=['total_amount'])

        return order


class OrderStatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)

    def validate_status(self, value):
        order = self.context['order']
        if not order.can_transition_to(value):
            raise serializers.ValidationError(
                f"Cannot transition from '{order.status}' to '{value}'."
            )
        return value
