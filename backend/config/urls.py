from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from accounts.views import UserViewSet
from inventory.views import (
    AllocationViewSet,
    AssetViewSet,
    CategoryViewSet,
    DashboardStatsView,
    EmployeeViewSet,
)

router = DefaultRouter()
router.register(r"categories", CategoryViewSet, basename="category")
router.register(r"assets", AssetViewSet, basename="asset")
router.register(r"employees", EmployeeViewSet, basename="employee")
router.register(r"allocations", AllocationViewSet, basename="allocation")
router.register(r"users", UserViewSet, basename="user")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/dashboard/stats/", DashboardStatsView.as_view(), name="dashboard-stats"),
    path("api/", include(router.urls)),
]
