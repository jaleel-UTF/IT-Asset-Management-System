from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import Allocation, Asset, Category, Employee


class CategorySerializer(serializers.ModelSerializer):
    asset_count = serializers.IntegerField(source="assets.count", read_only=True)

    class Meta:
        model = Category
        fields = ("id", "name", "slug", "description", "asset_count")


class EmployeeSerializer(serializers.ModelSerializer):
    full_name = serializers.ReadOnlyField()

    class Meta:
        model = Employee
        fields = (
            "id",
            "employee_id",
            "first_name",
            "last_name",
            "full_name",
            "email",
            "department",
            "designation",
            "phone",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")


class AssetSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    current_assignee = serializers.SerializerMethodField()

    class Meta:
        model = Asset
        fields = (
            "id",
            "asset_tag",
            "serial_number",
            "brand",
            "model",
            "category",
            "category_name",
            "category_slug",
            "status",
            "purchase_date",
            "notes",
            "current_assignee",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")

    def get_current_assignee(self, obj):
        active = obj.allocations.filter(return_date__isnull=True).select_related("employee").first()
        if not active:
            return None
        return {
            "allocation_id": active.id,
            "employee_id": active.employee.id,
            "employee_code": active.employee.employee_id,
            "full_name": active.employee.full_name,
            "assigned_date": active.assigned_date,
        }


class AllocationSerializer(serializers.ModelSerializer):
    asset_tag = serializers.CharField(source="asset.asset_tag", read_only=True)
    asset_brand = serializers.CharField(source="asset.brand", read_only=True)
    asset_model = serializers.CharField(source="asset.model", read_only=True)
    asset_category = serializers.CharField(source="asset.category.name", read_only=True)
    employee_name = serializers.CharField(source="employee.full_name", read_only=True)
    employee_code = serializers.CharField(source="employee.employee_id", read_only=True)
    assigned_by_username = serializers.CharField(
        source="assigned_by.username", read_only=True, default=None
    )

    class Meta:
        model = Allocation
        fields = (
            "id",
            "asset",
            "asset_tag",
            "asset_brand",
            "asset_model",
            "asset_category",
            "employee",
            "employee_name",
            "employee_code",
            "assigned_by",
            "assigned_by_username",
            "assigned_date",
            "return_date",
            "notes",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "assigned_by", "created_at", "updated_at")

    def validate(self, attrs):
        asset = attrs.get("asset") or (self.instance.asset if self.instance else None)
        assigned_date = attrs.get("assigned_date") or (
            self.instance.assigned_date if self.instance else None
        )
        return_date = attrs.get("return_date")
        if self.instance and "return_date" not in attrs:
            return_date = self.instance.return_date

        if return_date and assigned_date and return_date < assigned_date:
            raise serializers.ValidationError(
                {"return_date": "Return date cannot be earlier than assigned date."}
            )

        if self.instance is None and return_date is None and asset is not None:
            if asset.status != Asset.Status.AVAILABLE:
                raise serializers.ValidationError(
                    {"asset": f"Asset '{asset.asset_tag}' is currently {asset.status} and cannot be assigned."}
                )
        return attrs

    def create(self, validated_data):
        try:
            return super().create(validated_data)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.message_dict)
