from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models, transaction
from django.utils.text import slugify


class Category(models.Model):
    """IT equipment category such as Laptop, Desktop, or Printer."""

    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=100, unique=True, blank=True)
    description = models.TextField(blank=True)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return self.name


class Employee(models.Model):
    """Company employee who can be assigned IT assets."""

    employee_id = models.CharField(max_length=50, unique=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    department = models.CharField(max_length=100)
    designation = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["first_name", "last_name"]

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()

    def __str__(self) -> str:
        return f"{self.full_name} ({self.employee_id})"


class Asset(models.Model):
    """Trackable company IT equipment."""

    class Status(models.TextChoices):
        AVAILABLE = "available", "Available"
        ASSIGNED = "assigned", "Assigned"
        MAINTENANCE = "maintenance", "Maintenance"

    asset_tag = models.CharField(max_length=64, unique=True)
    serial_number = models.CharField(max_length=128, unique=True)
    brand = models.CharField(max_length=100)
    model = models.CharField(max_length=120)
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="assets",
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.AVAILABLE,
    )
    purchase_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at", "asset_tag"]

    def __str__(self) -> str:
        return f"{self.asset_tag} - {self.brand} {self.model}"


class Allocation(models.Model):
    """Assignment record linking an IT asset to an employee."""

    asset = models.ForeignKey(
        Asset,
        on_delete=models.CASCADE,
        related_name="allocations",
    )
    employee = models.ForeignKey(
        Employee,
        on_delete=models.PROTECT,
        related_name="allocations",
    )
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="performed_allocations",
    )
    assigned_date = models.DateField()
    return_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-assigned_date", "-created_at"]

    def clean(self):
        if self.return_date and self.assigned_date and self.return_date < self.assigned_date:
            raise ValidationError({"return_date": "Return date cannot be earlier than assigned date."})

        if self.pk is None and self.return_date is None:
            if self.asset.status != Asset.Status.AVAILABLE:
                raise ValidationError(
                    {"asset": f"Asset '{self.asset.asset_tag}' is currently {self.asset.status} and cannot be assigned."}
                )

    @transaction.atomic
    def save(self, *args, **kwargs):
        is_new = self.pk is None
        previous_return_date = None
        if not is_new:
            previous_return_date = (
                Allocation.objects.filter(pk=self.pk).values_list("return_date", flat=True).first()
            )

        self.full_clean()
        super().save(*args, **kwargs)

        if is_new and self.return_date is None:
            self.asset.status = Asset.Status.ASSIGNED
            self.asset.save(update_fields=["status", "updated_at"])
        elif not is_new and previous_return_date is None and self.return_date is not None:
            self.asset.status = Asset.Status.AVAILABLE
            self.asset.save(update_fields=["status", "updated_at"])

    def __str__(self) -> str:
        return f"{self.asset.asset_tag} -> {self.employee.full_name}"
