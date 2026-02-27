import mongoose from "mongoose";

const SnippetSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  code: { type: String, required: true },
  language: { type: String, required: true },
  category: String,
  tags: [String],
  difficulty: {
    type: String,
    enum: ["Easy", "Medium", "Hard"]
  },
  isPinned: { type: Boolean, default: false },
  revisionNeeded: { type: Boolean, default: false },
  userId: { type: String, required: true, index: true }
}, { timestamps: true });

// Text index for search functionality
// Explicitly set default_language to prevent MongoDB from using the document's 'language' field
// as a language override parameter for text indexing
SnippetSchema.index(
  { title: "text", tags: "text" },
  { 
    default_language: "english",
    weights: { title: 10, tags: 5 }
  }
);

// IMPORTANT: If you get "language override unsupported" errors, you may need to drop and recreate
// the text index in MongoDB. Run this in MongoDB shell or Compass:
// db.snippets.dropIndex("title_text_tags_text")
// The index will be recreated automatically with the correct settings on next app start

export default mongoose.models.Snippet || 
       mongoose.model("Snippet", SnippetSchema);
