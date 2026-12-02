from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from inventory.models import Allocation, Asset, Category, Employee

User = get_user_model()


class Command(BaseCommand):
    help = "Seed initial IT Asset Management System data (users, categories, employees, assets, allocations)."

    def handle(self, *args, **options):
        admin_user, created = User.objects.get_or_create(
            username="admin",
            defaults={
                "email": "admin@company.internal",
                "first_name": "System",
                "last_name": "Administrator",
                "role": User.Role.ADMIN,
                "department": "IT Operations",
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if created:
            admin_user.set_password("admin123")
            admin_user.save()

        standard_user, created = User.objects.get_or_create(
            username="viewer",
            defaults={
                "email": "viewer@company.internal",
                "first_name": "Alex",
                "last_name": "Morgan",
                "role": User.Role.USER,
                "department": "Finance",
            },
        )
        if created:
            standard_user.set_password("user123")
            standard_user.save()

        categories = {}
        for name, slug, desc in [
            ("Laptop", "laptop", "Portable business laptops and ultrabooks"),
            ("Desktop", "desktop", "Workstation desktops and all-in-one PCs"),
            ("Printer", "printer", "Networked laser and multifunction printers"),
        ]:
            cat, _ = Category.objects.get_or_create(
                slug=slug,
                defaults={"name": name, "description": desc},
            )
            categories[slug] = cat

        employees_data = [
            ("EMP-1001", "Priya", "Sharma", "priya.sharma@company.internal", "Engineering", "Senior Software Engineer"),
            ("EMP-1002", "Daniel", "Kim", "daniel.kim@company.internal", "Product", "Product Manager"),
            ("EMP-1003", "Elena", "Rostova", "elena.rostova@company.internal", "Design", "UX Lead"),
            ("EMP-1004", "Marcus", "Vance", "marcus.vance@company.internal", "Finance", "Financial Analyst"),
            ("EMP-1005", "Nadia", "Al-Mansoor", "nadia.almansoor@company.internal", "HR", "HR Business Partner"),
        ]
        employees = []
        for emp_id, fn, ln, email, dept, desig in employees_data:
            emp, _ = Employee.objects.get_or_create(
                employee_id=emp_id,
                defaults={
                    "first_name": fn,
                    "last_name": ln,
                    "email": email,
                    "department": dept,
                    "designation": desig,
                },
            )
            employees.append(emp)

        today = date.today()
        assets_data = [
            ("IT-LPT-001", "SN-LPT-9001", "Dell", "Latitude 7440", "laptop", Asset.Status.AVAILABLE, today - timedelta(days=120)),
            ("IT-LPT-002", "SN-LPT-9002", "Lenovo", "ThinkPad X1 Carbon", "laptop", Asset.Status.AVAILABLE, today - timedelta(days=95)),
            ("IT-LPT-003", "SN-LPT-9003", "Apple", "MacBook Pro 14", "laptop", Asset.Status.AVAILABLE, today - timedelta(days=60)),
            ("IT-LPT-004", "SN-LPT-9004", "HP", "EliteBook 840 G10", "laptop", Asset.Status.MAINTENANCE, today - timedelta(days=300)),
            ("IT-DSK-001", "SN-DSK-8001", "Dell", "OptiPlex 7010", "desktop", Asset.Status.AVAILABLE, today - timedelta(days=200)),
            ("IT-DSK-002", "SN-DSK-8002", "HP", "ProDesk 600 G9", "desktop", Asset.Status.AVAILABLE, today - timedelta(days=150)),
            ("IT-DSK-003", "SN-DSK-8003", "Lenovo", "ThinkCentre M90q", "desktop", Asset.Status.AVAILABLE, today - timedelta(days=80)),
            ("IT-PRT-001", "SN-PRT-7001", "HP", "LaserJet Enterprise M507", "printer", Asset.Status.AVAILABLE, today - timedelta(days=400)),
            ("IT-PRT-002", "SN-PRT-7002", "Canon", "imageRUNNER C3226i", "printer", Asset.Status.MAINTENANCE, today - timedelta(days=500)),
        ]

        created_assets = {}
        for tag, sn, brand, model_name, cat_slug, status_val, pdate in assets_data:
            asset, _ = Asset.objects.get_or_create(
                asset_tag=tag,
                defaults={
                    "serial_number": sn,
                    "brand": brand,
                    "model": model_name,
                    "category": categories[cat_slug],
                    "status": status_val,
                    "purchase_date": pdate,
                },
            )
            created_assets[tag] = asset

        # Create initial allocations if none exist yet
        if Allocation.objects.count() == 0:
            Allocation.objects.create(
                asset=created_assets["IT-LPT-001"],
                employee=employees[0],
                assigned_by=admin_user,
                assigned_date=today - timedelta(days=30),
                notes="Primary engineering workstation",
            )
            Allocation.objects.create(
                asset=created_assets["IT-LPT-002"],
                employee=employees[1],
                assigned_by=admin_user,
                assigned_date=today - timedelta(days=15),
                notes="Product team travel laptop",
            )
            Allocation.objects.create(
                asset=created_assets["IT-DSK-001"],
                employee=employees[3],
                assigned_by=admin_user,
                assigned_date=today - timedelta(days=45),
                notes="Finance desk workstation",
            )

        self.stdout.write(self.style.SUCCESS("Seeded IT Asset Management System data successfully."))
