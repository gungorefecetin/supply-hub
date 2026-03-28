import json

from channels.generic.websocket import AsyncWebsocketConsumer


class OrderConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for order-related real-time updates.

    Group assignments based on role:
    - Customer  -> orders_user_{user_id}  (own order updates)
    - Sales rep -> orders_sales_{user_id} (assigned order updates + new orders)
    - Admin     -> orders_admin           (all order updates)
    """

    async def connect(self):
        user = self.scope.get('user')
        if not user or user.is_anonymous:
            await self.close(code=4001)
            return

        self.groups_to_join = []

        if user.role == 'customer':
            self.groups_to_join.append(f'orders_user_{user.id}')
        elif user.role == 'sales_rep':
            self.groups_to_join.append(f'orders_sales_{user.id}')
        elif user.role == 'admin':
            self.groups_to_join.append('orders_admin')

        for group in self.groups_to_join:
            await self.channel_layer.group_add(group, self.channel_name)

        await self.accept()

    async def disconnect(self, close_code):
        for group in getattr(self, 'groups_to_join', []):
            await self.channel_layer.group_discard(group, self.channel_name)

    # --- Event handlers (called by channel_layer.group_send) ---

    async def order_update(self, event):
        await self.send(text_data=json.dumps(event['data']))

    async def new_order(self, event):
        await self.send(text_data=json.dumps(event['data']))


class NotificationConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for cross-cutting notifications.

    Group assignments:
    - Sales rep -> notifications_sales
    - Admin     -> notifications_admin
    """

    async def connect(self):
        user = self.scope.get('user')
        if not user or user.is_anonymous:
            await self.close(code=4001)
            return

        self.groups_to_join = []

        if user.role == 'sales_rep':
            self.groups_to_join.append('notifications_sales')
        elif user.role == 'admin':
            self.groups_to_join.append('notifications_admin')
        elif user.role == 'customer':
            self.groups_to_join.append(f'notifications_user_{user.id}')

        for group in self.groups_to_join:
            await self.channel_layer.group_add(group, self.channel_name)

        await self.accept()

    async def disconnect(self, close_code):
        for group in getattr(self, 'groups_to_join', []):
            await self.channel_layer.group_discard(group, self.channel_name)

    async def notification(self, event):
        await self.send(text_data=json.dumps(event['data']))
