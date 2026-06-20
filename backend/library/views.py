from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Book, Member, Loan
from .serializers import (
    BookSerializer,
    MemberSerializer,
    LoanSerializer,
    BorrowSerializer,
)


class BookViewSet(viewsets.ModelViewSet):
    queryset = Book.objects.all()
    serializer_class = BookSerializer


class MemberViewSet(viewsets.ModelViewSet):
    queryset = Member.objects.all()
    serializer_class = MemberSerializer

    @action(detail=True, methods=["get"])
    def loans(self, request, pk=None):
        """Active loans for a single member."""
        member = self.get_object()
        qs = member.loans.filter(returned_at__isnull=True).select_related("book")
        return Response(LoanSerializer(qs, many=True).data)


class LoanViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Loan.objects.select_related("book", "member").all()
    serializer_class = LoanSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        active = self.request.query_params.get("active")
        if active is not None:
            if active.lower() in ("1", "true", "yes"):
                qs = qs.filter(returned_at__isnull=True)
            elif active.lower() in ("0", "false", "no"):
                qs = qs.filter(returned_at__isnull=False)
        return qs

    @action(detail=False, methods=["post"])
    def borrow(self, request):
        """Record a borrowing. Atomically decrements copies_available."""
        s = BorrowSerializer(data=request.data)
        s.is_valid(raise_exception=True)

        with transaction.atomic():
            book = (
                Book.objects.select_for_update()
                .filter(pk=s.validated_data["book"])
                .first()
            )
            if not book:
                return Response({"detail": "Book not found."}, status=status.HTTP_404_NOT_FOUND)
            if book.copies_available <= 0:
                return Response(
                    {"detail": "No copies available."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            member = get_object_or_404(Member, pk=s.validated_data["member"])

            loan = Loan.objects.create(book=book, member=member)
            book.copies_available -= 1
            book.save(update_fields=["copies_available"])

        return Response(LoanSerializer(loan).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="return")
    def mark_returned(self, request, pk=None):
        """Mark a loan as returned. Increments copies_available."""
        with transaction.atomic():
            loan = (
                Loan.objects.select_for_update()
                .select_related("book")
                .filter(pk=pk)
                .first()
            )
            if not loan:
                return Response({"detail": "Loan not found."}, status=status.HTTP_404_NOT_FOUND)
            if loan.returned_at is not None:
                return Response(
                    {"detail": "Loan already returned."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            loan.returned_at = timezone.now()
            loan.save(update_fields=["returned_at"])
            book = Book.objects.select_for_update().get(pk=loan.book_id)
            book.copies_available += 1
            book.save(update_fields=["copies_available"])

        return Response(LoanSerializer(loan).data)
