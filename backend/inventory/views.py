from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdminOrReadOnly

from .filters import AllocationFilter, AssetFilter
from .models import Allocation, Asset, Category, Employee
from .serializers import (
    AllocationSerializer,
    AssetSerializer,
    CategorySerializer,
    EmployeeSerializer,
)

User = get_user_model()


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    search_fields = ("name", "slug", "description")


class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.all()
    serializer_class = EmployeeSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_fields = ("department", "is_active")
    search_fields = ("employee_id", "first_name", "last_name", "email", "department", "designation")
    ordering_fields = ("employee_id", "first_name", "last_name", "department", "created_at")


class AssetViewSet(viewsets.ModelViewSet):
    queryset = Asset.objects.select_related("category").prefetch_related("allocations__employee").all()
    serializer_class = AssetSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_class = AssetFilter
    search_fields = ("asset_tag", "serial_number", "brand", "model", "category__name")
    ordering_fields = ("asset_tag", "brand", "model", "status", "purchase_date", "created_at")


class AllocationViewSet(viewsets.ModelViewSet):
    queryset = Allocation.objects.select_related(
        "asset", "asset__category", "employee", "assigned_by"
    ).all()
    serializer_class = AllocationSerializer
    permission_classes = [IsAdminOrReadOnly]
    filterset_class = AllocationFilter
    search_fields = (
        "asset__asset_tag",
        "asset__serial_number",
        "asset__brand",
        "asset__model",
        "employee__first_name",
        "employee__last_name",
        "employee__employee_id",
    )
    ordering_fields = ("assigned_date", "return_date", "created_at")

    def perform_create(self, serializer):
        serializer.save(assigned_by=self.request.user)

    @action(detail=True, methods=["post"], url_path="return")
    def return_asset(self, request, pk=None):
        allocation = self.get_object()
        if allocation.return_date is not None:
            return Response(
                {"detail": "This asset has already been returned."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return_date = request.data.get("return_date") or timezone.localdate()
        serializer = self.get_serializer(
            allocation,
            data={"return_date": return_date},
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class DashboardStatsView(APIView):
    """Real-time aggregated inventory statistics for the dashboard."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        asset_stats = Asset.objects.aggregate(
            total_assets=Count("id"),
            assigned_laptops=Count(
                "id",
                filter=Q(category__slug="laptop", status=Asset.Status.ASSIGNED),
            ),
            assigned_desktops=Count(
                "id",
                filter=Q(category__slug="desktop", status=Asset.Status.ASSIGNED),
            ),
            spare_laptops=Count(
                "id",
                filter=Q(category__slug="laptop", status=Asset.Status.AVAILABLE),
            ),
            spare_desktops=Count(
                "id",
                filter=Q(category__slug="desktop", status=Asset.Status.AVAILABLE),
            ),
            total_printers=Count(
                "id",
                filter=Q(category__slug="printer"),
            ),
            under_maintenance=Count(
                "id",
                filter=Q(status=Asset.Status.MAINTENANCE),
            ),
        )

        active_users = User.objects.filter(is_active=True).count()

        recent_allocations = Allocation.objects.select_related(
            "asset", "asset__category", "employee", "assigned_by"
        )[:5]

        return Response(
            {
                **asset_stats,
                "active_users": active_users,
                "recent_allocations": AllocationSerializer(recent_allocations, many=True).data,
            }
        )
