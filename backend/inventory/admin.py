from django.contrib import admin

from .models import Allocation, Asset, Category, Employee


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "description")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Employee)
class EmployeeAdmin(admin.ModelAdmin):
    list_display = ("employee_id", "first_name", "last_name", "email", "department", "is_active")
    list_filter = ("department", "is_active")
    search_fields = ("employee_id", "first_name", "last_name", "email")


@admin.register(Asset)
class AssetAdmin(admin.ModelAdmin):
    list_display = ("asset_tag", "serial_number", "brand", "model", "category", "status", "purchase_date")
    list_filter = ("status", "category", "brand")
    search_fields = ("asset_tag", "serial_number", "brand", "model")


@admin.register(Allocation)
class AllocationAdmin(admin.ModelAdmin):
    list_display = ("asset", "employee", "assigned_date", "return_date", "assigned_by")
    list_filter = ("assigned_date", "return_date")
    search_fields = ("asset__asset_tag", "employee__first_name", "employee__last_name")
