from datetime import date

from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from inventory.models import Allocation, Asset, Category, Employee

User = get_user_model()


class ITAssetManagementAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username="admin_test",
            email="admin@test.internal",
            password="password123",
            role=User.Role.ADMIN,
        )
        self.user = User.objects.create_user(
            username="viewer_test",
            email="viewer@test.internal",
            password="password123",
            role=User.Role.USER,
        )
        self.laptop_cat = Category.objects.create(name="Laptop", slug="laptop")
        self.desktop_cat = Category.objects.create(name="Desktop", slug="desktop")
        self.printer_cat = Category.objects.create(name="Printer", slug="printer")

        self.employee = Employee.objects.create(
            employee_id="EMP-01",
            first_name="Jane",
            last_name="Doe",
            email="jane.doe@test.internal",
            department="Engineering",
        )
        self.laptop = Asset.objects.create(
            asset_tag="LPT-001",
            serial_number="SN-1001",
            brand="Dell",
            model="XPS 13",
            category=self.laptop_cat,
            status=Asset.Status.AVAILABLE,
            purchase_date=date(2025, 1, 15),
        )
        self.desktop = Asset.objects.create(
            asset_tag="DSK-001",
            serial_number="SN-2001",
            brand="HP",
            model="ProDesk",
            category=self.desktop_cat,
            status=Asset.Status.MAINTENANCE,
        )
        self.printer = Asset.objects.create(
            asset_tag="PRT-001",
            serial_number="SN-3001",
            brand="Canon",
            model="MF455",
            category=self.printer_cat,
            status=Asset.Status.AVAILABLE,
        )

    def _login(self, username, password="password123"):
        res = self.client.post(
            reverse("token_obtain_pair"),
            {"username": username, "password": password},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        return res.data

    def test_unauthenticated_access_rejected(self):
        res = self.client.get("/api/assets/")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_user_has_read_only_access_and_cannot_manage_users(self):
        self._login("viewer_test")

        # Can read assets & dashboard
        self.assertEqual(self.client.get("/api/assets/").status_code, status.HTTP_200_OK)
        self.assertEqual(self.client.get("/api/dashboard/stats/").status_code, status.HTTP_200_OK)

        # Cannot create, update, or delete assets
        create_res = self.client.post(
            "/api/assets/",
            {
                "asset_tag": "LPT-999",
                "serial_number": "SN-999",
                "brand": "Lenovo",
                "model": "ThinkPad",
                "category": self.laptop_cat.id,
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_403_FORBIDDEN)

        patch_res = self.client.patch(
            f"/api/assets/{self.laptop.id}/",
            {"brand": "Hacked"},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_403_FORBIDDEN)

        del_res = self.client.delete(f"/api/assets/{self.laptop.id}/")
        self.assertEqual(del_res.status_code, status.HTTP_403_FORBIDDEN)

        # Cannot access user management
        self.assertEqual(self.client.get("/api/users/").status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_crud_assets_and_search_filter(self):
        self._login("admin_test")

        create_res = self.client.post(
            "/api/assets/",
            {
                "asset_tag": "LPT-002",
                "serial_number": "SN-1002",
                "brand": "Apple",
                "model": "MacBook Air",
                "category": self.laptop_cat.id,
                "status": "available",
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)

        search_res = self.client.get("/api/assets/?search=MacBook")
        self.assertEqual(search_res.status_code, status.HTTP_200_OK)
        self.assertEqual(search_res.data["count"], 1)
        self.assertEqual(search_res.data["results"][0]["asset_tag"], "LPT-002")

        filter_res = self.client.get("/api/assets/?status=maintenance")
        self.assertEqual(filter_res.status_code, status.HTTP_200_OK)
        self.assertEqual(filter_res.data["count"], 1)
        self.assertEqual(filter_res.data["results"][0]["asset_tag"], "DSK-001")

    def test_allocation_updates_asset_status_and_return_restores_it(self):
        self._login("admin_test")

        # Assign available laptop
        alloc_res = self.client.post(
            "/api/allocations/",
            {
                "asset": self.laptop.id,
                "employee": self.employee.id,
                "assigned_date": "2026-12-01",
            },
            format="json",
        )
        self.assertEqual(alloc_res.status_code, status.HTTP_201_CREATED)
        self.laptop.refresh_from_db()
        self.assertEqual(self.laptop.status, Asset.Status.ASSIGNED)

        # Cannot double-assign an already assigned asset
        dup_res = self.client.post(
            "/api/allocations/",
            {
                "asset": self.laptop.id,
                "employee": self.employee.id,
                "assigned_date": "2026-12-02",
            },
            format="json",
        )
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Return asset
        alloc_id = alloc_res.data["id"]
        ret_res = self.client.post(
            f"/api/allocations/{alloc_id}/return/",
            {"return_date": "2026-12-02"},
            format="json",
        )
        self.assertEqual(ret_res.status_code, status.HTTP_200_OK)
        self.laptop.refresh_from_db()
        self.assertEqual(self.laptop.status, Asset.Status.AVAILABLE)

    def test_dashboard_stats_match_database(self):
        self._login("admin_test")
        Allocation.objects.create(
            asset=self.laptop,
            employee=self.employee,
            assigned_by=self.admin,
            assigned_date=date(2026, 12, 1),
        )

        res = self.client.get("/api/dashboard/stats/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["total_assets"], 3)
        self.assertEqual(res.data["active_users"], 2)
        self.assertEqual(res.data["assigned_laptops"], 1)
        self.assertEqual(res.data["spare_laptops"], 0)
        self.assertEqual(res.data["assigned_desktops"], 0)
        self.assertEqual(res.data["spare_desktops"], 0)
        self.assertEqual(res.data["total_printers"], 1)
        self.assertEqual(res.data["under_maintenance"], 1)

    def test_admin_can_create_user_and_login_with_logout(self):
        login_data = self._login("admin_test")
        user_res = self.client.post(
            "/api/users/",
            {
                "username": "new_user",
                "email": "new@test.internal",
                "password": "strongpassword",
                "role": "user",
            },
            format="json",
        )
        self.assertEqual(user_res.status_code, status.HTTP_201_CREATED)

        logout_res = self.client.post(
            reverse("auth_logout"),
            {"refresh": login_data["refresh"]},
            format="json",
        )
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)
