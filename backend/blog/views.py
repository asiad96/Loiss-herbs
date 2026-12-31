from rest_framework import generics, permissions
from rest_framework.response import Response

from .models import BlogPost, Comment
from .serializers import (
    BlogPostListSerializer,
    BlogPostDetailSerializer,
    CommentSerializer,
)


class BlogPostListView(generics.ListAPIView):
    serializer_class = BlogPostListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = BlogPost.objects.filter(status="published").select_related("author")
        category = self.request.query_params.get("category")
        if category:
            qs = qs.filter(categories=category)
        return qs


class BlogPostDetailView(generics.RetrieveAPIView):
    queryset = BlogPost.objects.filter(status="published").select_related("author")
    serializer_class = BlogPostDetailSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"


class CommentCreateView(generics.CreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.AllowAny]

    def perform_create(self, serializer):
        post = generics.get_object_or_404(
            BlogPost, slug=self.kwargs["slug"], status="published"
        )
        # Comments default to unapproved until the owner moderates.
        serializer.save(post=post, is_approved=False)

    def create(self, request, *args, **kwargs):
        response = super().create(request, *args, **kwargs)
        response.data = {
            "message": "Comment submitted — it will appear once approved.",
        }
        return response
