from rest_framework import serializers
from .models import User


class UserListSerializer(serializers.ModelSerializer):
    assigned_sales_rep_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'email', 'first_name', 'last_name', 'role',
            'assigned_sales_rep', 'assigned_sales_rep_name', 'created_at',
        )
        read_only_fields = fields

    def get_assigned_sales_rep_name(self, obj):
        if obj.assigned_sales_rep:
            return f'{obj.assigned_sales_rep.first_name} {obj.assigned_sales_rep.last_name}'
        return None


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('role', 'assigned_sales_rep')

    def validate(self, attrs):
        role = attrs.get('role', self.instance.role)
        assigned_sales_rep = attrs.get('assigned_sales_rep', self.instance.assigned_sales_rep)

        # Only customers can have assigned sales reps
        if role != 'customer' and assigned_sales_rep is not None:
            attrs['assigned_sales_rep'] = None

        # Validate the assigned user is actually a sales rep
        if assigned_sales_rep and assigned_sales_rep.role != 'sales_rep':
            raise serializers.ValidationError({
                'assigned_sales_rep': 'Assigned user must have the sales_rep role.'
            })

        return attrs
