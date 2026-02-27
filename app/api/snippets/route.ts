import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Snippet from "@/models/Snippet";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const language = searchParams.get("language");
    const category = searchParams.get("category");
    const difficulty = searchParams.get("difficulty");
    const sort = searchParams.get("sort") || "newest";
    const search = searchParams.get("search");

    let query: any = { userId: session.user.id };

    if (language) query.language = language;
    if (category) query.category = category;
    if (difficulty) query.difficulty = difficulty;
    if (search) {
      query.$text = { $search: search };
    }

    let sortOption: any = {};
    if (sort === "newest") {
      sortOption.createdAt = -1;
    } else if (sort === "pinned") {
      sortOption.isPinned = -1;
      sortOption.createdAt = -1;
    }

    const snippets = await Snippet.find(query)
      .sort(sortOption)
      .lean();

    return NextResponse.json(snippets);
  } catch (error) {
    console.error("Error fetching snippets:", error);
    return NextResponse.json(
      { error: "Failed to fetch snippets" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const body = await request.json();
    console.log("Request body:", JSON.stringify(body, null, 2));
    
    // Validate and sanitize input
    const snippetData: any = {
      title: body.title?.trim(),
      description: body.description?.trim() || "",
      code: body.code?.trim(),
      language: body.language?.trim(),
      category: body.category?.trim() || "",
      tags: Array.isArray(body.tags) ? body.tags : [],
      difficulty: body.difficulty || "Medium",
      isPinned: body.isPinned || false,
      userId: session.user.id,
    };
    
    // Validate required fields
    if (!snippetData.title || !snippetData.code || !snippetData.language) {
      return NextResponse.json(
        { error: "Missing required fields: title, code, and language are required" },
        { status: 400 }
      );
    }
    
    console.log("Snippet data to create:", JSON.stringify(snippetData, null, 2));
    
    // Use new Snippet() and save() instead of create() to avoid text index language override issues
    const snippet = new Snippet(snippetData);
    await snippet.save();

    return NextResponse.json(snippet, { status: 201 });
  } catch (error: any) {
    console.error("Error creating snippet:", error);
    console.error("Error name:", error?.name);
    console.error("Error message:", error?.message);
    console.error("Error stack:", error?.stack);
    console.error("Full error object:", JSON.stringify(error, null, 2));
    
    // Return more detailed error information
    let errorMessage = "Failed to create snippet";
    if (error instanceof Error) {
      errorMessage = error.message;
    } else if (error?.message) {
      errorMessage = error.message;
    }
    
    // Handle Mongoose validation errors
    if (error?.name === "ValidationError") {
      const validationErrors = Object.values(error.errors || {}).map((err: any) => err.message);
      return NextResponse.json(
        { error: "Validation error", details: validationErrors },
        { status: 400 }
      );
    }
    
    // Handle MongoDB duplicate key errors
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "Duplicate entry", details: error.keyValue },
        { status: 400 }
      );
    }
    
    // Handle MongoDB text index language override errors
    if (errorMessage.includes("language override unsupported")) {
      return NextResponse.json(
        { 
          error: "Database index configuration issue",
          details: [
            "The text index needs to be recreated. Please run this command in MongoDB:",
            "db.snippets.dropIndex('title_text_tags_text')",
            "Then restart your application to recreate the index with correct settings."
          ]
        },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: errorMessage, details: error?.toString() },
      { status: 500 }
    );
  }
}
