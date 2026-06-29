"""Shared pagination classes — page-number + limit-offset helpers."""
from rest_framework.pagination import PageNumberPagination


class StandardPagination(PageNumberPagination):
    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 100

    def get_paginated_response(self, data):
        response = super().get_paginated_response(data)
        # enrich with first/last page numbers for mobile-friendly UI
        response.data["first_page"] = 1
        response.data["last_page"] = self.page.paginator.num_pages
        response.data["current_page"] = self.page.number
        response.data["total_pages"] = self.page.paginator.num_pages
        return response


class LargePagination(StandardPagination):
    page_size = 24
