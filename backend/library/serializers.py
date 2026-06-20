from rest_framework import serializers
from .models import Book, Member, Loan


class BookSerializer(serializers.ModelSerializer):
    class Meta:
        model = Book
        fields = ["id", "title", "author", "isbn", "copies_total", "copies_available", "created_at"]
        read_only_fields = ["id", "created_at", "copies_available"]

    def create(self, validated_data):
        # New books start fully available.
        validated_data["copies_available"] = validated_data.get("copies_total", 1)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        new_total = validated_data.get("copies_total", instance.copies_total)
        delta = new_total - instance.copies_total
        instance = super().update(instance, validated_data)
        if delta:
            instance.copies_available = max(0, instance.copies_available + delta)
            instance.save(update_fields=["copies_available"])
        return instance


class MemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = Member
        fields = ["id", "name", "email", "phone", "created_at"]
        read_only_fields = ["id", "created_at"]


class LoanSerializer(serializers.ModelSerializer):
    book_title = serializers.CharField(source="book.title", read_only=True)
    member_name = serializers.CharField(source="member.name", read_only=True)

    class Meta:
        model = Loan
        fields = ["id", "book", "member", "book_title", "member_name", "borrowed_at", "returned_at"]
        read_only_fields = ["id", "borrowed_at", "returned_at"]


class BorrowSerializer(serializers.Serializer):
    book = serializers.UUIDField()
    member = serializers.UUIDField()
