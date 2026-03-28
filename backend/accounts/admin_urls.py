from django.urls import path
from . import admin_views

urlpatterns = [
    path('dashboard/', admin_views.DashboardView.as_view(), name='admin-dashboard'),
    path('users/', admin_views.UserListView.as_view(), name='admin-user-list'),
    path('users/<int:pk>/', admin_views.UserUpdateView.as_view(), name='admin-user-update'),
    path('sales-reps/', admin_views.SalesRepListView.as_view(), name='admin-sales-rep-list'),
]
