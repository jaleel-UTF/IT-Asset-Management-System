import django_filters

from .models import Allocation, Asset


class AssetFilter(django_filters.FilterSet):
    category_slug = django_filters.CharFilter(field_name="category__slug", lookup_expr="iexact")
    brand = django_filters.CharFilter(field_name="brand", lookup_expr="icontains")

    class Meta:
        model = Asset
        fields = ("status", "category", "category_slug", "brand")


class AllocationFilter(django_filters.FilterSet):
    active = django_filters.BooleanFilter(method="filter_active")

    class Meta:
        model = Allocation
        fields = ("asset", "employee", "active")

    def filter_active(self, queryset, name, value):
        if value is True:
            return queryset.filter(return_date__isnull=True)
        if value is False:
            return queryset.filter(return_date__isnull=False)
        return queryset
