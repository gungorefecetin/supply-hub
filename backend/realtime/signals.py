from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from orders.models import Order


@receiver(pre_save, sender=Order)
def capture_previous_status(sender, instance, **kwargs):
    """Stash the old status before save so post_save can detect changes."""
    if instance.pk:
        try:
            instance._previous_status = Order.objects.values_list(
                'status', flat=True
            ).get(pk=instance.pk)
        except Order.DoesNotExist:
            instance._previous_status = None
    else:
        instance._previous_status = None


@receiver(post_save, sender=Order)
def broadcast_order_event(sender, instance, created, **kwargs):
    """Broadcast order events to relevant WebSocket groups."""
    channel_layer = get_channel_layer()
    if channel_layer is None:
        return

    order_data = {
        'id': instance.id,
        'order_number': instance.order_number,
        'status': instance.status,
        'total_amount': str(instance.total_amount),
        'customer_name': f'{instance.customer.first_name} {instance.customer.last_name}',
        'created_at': instance.created_at.isoformat() if instance.created_at else None,
    }

    send = async_to_sync(channel_layer.group_send)

    if created:
        # New order — notify sales rep and admins
        payload = {
            'type': 'new_order',
            'data': {
                'type': 'new_order',
                **order_data,
            },
        }

        # Sales rep assigned to this order
        if instance.sales_rep_id:
            send(f'orders_sales_{instance.sales_rep_id}', payload)

        # All admins
        send('orders_admin', payload)

        # Notification channel for sales reps
        notification_payload = {
            'type': 'notification',
            'data': {
                'type': 'new_order',
                'title': 'New Order',
                'message': f'{order_data["customer_name"]} placed order {instance.order_number}',
                **order_data,
            },
        }
        send('notifications_sales', notification_payload)
        send('notifications_admin', notification_payload)

    else:
        # Status change — notify customer, sales rep, and admins
        previous_status = getattr(instance, '_previous_status', None)
        if previous_status and previous_status != instance.status:
            payload = {
                'type': 'order_update',
                'data': {
                    'type': 'order_update',
                    'previous_status': previous_status,
                    **order_data,
                },
            }

            # Customer who owns this order
            send(f'orders_user_{instance.customer_id}', payload)

            # Sales rep managing this order
            if instance.sales_rep_id:
                send(f'orders_sales_{instance.sales_rep_id}', payload)

            # All admins
            send('orders_admin', payload)

            # Notification to the customer
            notification_payload = {
                'type': 'notification',
                'data': {
                    'type': 'order_status',
                    'title': 'Order Updated',
                    'message': f'Order {instance.order_number} is now {instance.status}',
                    **order_data,
                },
            }
            send(f'notifications_user_{instance.customer_id}', notification_payload)
