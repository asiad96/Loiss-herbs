import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import Loading from "../components/Loading";

export default function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [comment, setComment] = useState({ author_name: "", email: "", content: "" });
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    api.get(`/blog/posts/${slug}/`).then(({ data }) => setPost(data));
  }, [slug]);

  if (!post) return <Loading />;

  async function submitComment(e) {
    e.preventDefault();
    setSubmitError(null);
    try {
      await api.post(`/blog/posts/${slug}/comments/`, comment);
      setSubmitted(true);
      setComment({ author_name: "", email: "", content: "" });
    } catch (err) {
      setSubmitError("Could not submit comment. Please try again.");
    }
  }

  return (
    <article className="max-w-3xl mx-auto px-6 py-12">
      <Link to="/blog" className="text-sage-600 hover:text-sage-800 text-sm mb-6 inline-block">
        ← Back to journal
      </Link>

      <p className="uppercase tracking-wider text-xs text-amber-dark mb-3">
        {post.category_display}
      </p>
      <h1 className="font-serif text-5xl text-sage-800 mb-3 leading-tight">
        {post.title}
      </h1>
      <p className="text-sage-500 text-sm mb-8">
        {post.published_date} · by {post.author}
      </p>

      {post.featured_image && (
        <img
          src={post.featured_image}
          alt={post.title}
          className="w-full h-auto rounded-xl mb-10"
        />
      )}

      <div className="prose prose-lg text-sage-800 leading-relaxed whitespace-pre-line">
        {post.content}
      </div>

      {/* Comments */}
      <section className="mt-16 pt-10 border-t border-sage-100">
        <h2 className="font-serif text-2xl text-sage-800 mb-6">Comments</h2>

        {post.comments.length === 0 ? (
          <p className="text-sage-500 italic text-sm">No comments yet — be the first.</p>
        ) : (
          <div className="space-y-6 mb-10">
            {post.comments.map((c) => (
              <div key={c.id} className="bg-sage-50 rounded-lg p-5">
                <p className="font-medium text-sage-800">{c.author_name}</p>
                <p className="text-xs text-sage-500 mb-2">
                  {new Date(c.created_at).toLocaleDateString()}
                </p>
                <p className="text-sage-700 whitespace-pre-line">{c.content}</p>
              </div>
            ))}
          </div>
        )}

        <h3 className="font-serif text-xl text-sage-800 mb-4">Leave a comment</h3>
        {submitted ? (
          <p className="bg-sage-50 border border-sage-100 rounded-lg p-4 text-sage-700 text-sm">
            Thank you! Your comment will appear once it's been approved.
          </p>
        ) : (
          <form onSubmit={submitComment} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="label">Name</label>
                <input
                  className="input"
                  value={comment.author_name}
                  onChange={(e) => setComment({ ...comment, author_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="label">Email (not shown)</label>
                <input
                  type="email"
                  className="input"
                  value={comment.email}
                  onChange={(e) => setComment({ ...comment, email: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="label">Comment</label>
              <textarea
                className="input"
                rows={4}
                value={comment.content}
                onChange={(e) => setComment({ ...comment, content: e.target.value })}
                required
              />
            </div>
            {submitError && <p className="text-red-600 text-sm">{submitError}</p>}
            <button type="submit" className="btn-primary">Post comment</button>
          </form>
        )}
      </section>
    </article>
  );
}
