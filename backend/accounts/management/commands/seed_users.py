from django.core.management.base import BaseCommand

from accounts.models import User


class Command(BaseCommand):
    help = 'Seed demo users: 1 admin, 2 sales reps, 3 customers'

    def handle(self, *args, **options):
        users = [
            {'email': 'admin@supplyhub.com', 'password': 'admin123', 'first_name': 'Admin', 'last_name': 'User', 'role': 'admin', 'is_staff': True},
            {'email': 'sales1@supplyhub.com', 'password': 'sales123', 'first_name': 'Sarah', 'last_name': 'Sales', 'role': 'sales_rep'},
            {'email': 'sales2@supplyhub.com', 'password': 'sales123', 'first_name': 'Sam', 'last_name': 'Seller', 'role': 'sales_rep'},
            {'email': 'customer1@supplyhub.com', 'password': 'customer123', 'first_name': 'Alice', 'last_name': 'Chen', 'role': 'customer'},
            {'email': 'customer2@supplyhub.com', 'password': 'customer123', 'first_name': 'Bob', 'last_name': 'Martinez', 'role': 'customer'},
            {'email': 'customer3@supplyhub.com', 'password': 'customer123', 'first_name': 'Carol', 'last_name': 'Johnson', 'role': 'customer'},
        ]

        created_users = {}
        for data in users:
            password = data.pop('password')
            user, created = User.objects.get_or_create(
                email=data['email'],
                defaults=data,
            )
            if created:
                user.set_password(password)
                user.save()
                self.stdout.write(self.style.SUCCESS(f'  Created {user.role}: {user.email}'))
            else:
                self.stdout.write(f'  Already exists: {user.email}')
            created_users[user.email] = user

        # Assign customers to sales reps
        sales1 = created_users['sales1@supplyhub.com']
        sales2 = created_users['sales2@supplyhub.com']

        for email, rep in [('customer1@supplyhub.com', sales1), ('customer2@supplyhub.com', sales1), ('customer3@supplyhub.com', sales2)]:
            customer = created_users[email]
            if customer.assigned_sales_rep != rep:
                customer.assigned_sales_rep = rep
                customer.save()

        self.stdout.write('')
        self.stdout.write(self.style.SUCCESS('Seed complete! Login credentials:'))
        self.stdout.write('  admin@supplyhub.com     / admin123      (admin)')
        self.stdout.write('  sales1@supplyhub.com    / sales123      (sales_rep)')
        self.stdout.write('  sales2@supplyhub.com    / sales123      (sales_rep)')
        self.stdout.write('  customer1@supplyhub.com / customer123   (customer)')
        self.stdout.write('  customer2@supplyhub.com / customer123   (customer)')
        self.stdout.write('  customer3@supplyhub.com / customer123   (customer)')
