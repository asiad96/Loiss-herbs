from rest_framework import serializers

from .models import BlogPost, Comment


class CommentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Comment
        fields = ["id", "author_name", "email", "content", "created_at"]
        read_only_fields = ["created_at"]
        extra_kwargs = {"email": {"write_only": True}}


class BlogPostListSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="author.get_full_name", read_only=True)
    featured_image = serializers.SerializerMethodField()
    category_display = serializers.CharField(
        source="get_categories_display", read_only=True
    )

    class Meta:
        model = BlogPost
        fields = [
            "id",
            "title",
            "slug",
            "author",
            "featured_image",
            "categories",
            "category_display",
            "published_date",
        ]

    def get_featured_image(self, obj):
        if not obj.featured_image:
            return None
        request = self.context.get("request")
        url = obj.featured_image.url
        return request.build_absolute_uri(url) if request else url


class BlogPostDetailSerializer(BlogPostListSerializer):
    comments = serializers.SerializerMethodField()

    class Meta(BlogPostListSerializer.Meta):
        fields = BlogPostListSerializer.Meta.fields + ["content", "comments"]

    def get_comments(self, obj):
        approved = obj.comments.filter(is_approved=True)
        return CommentSerializer(approved, many=True).data
