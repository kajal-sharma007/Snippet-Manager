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

    const userId = session.user.id;

    // Calculate date range for "this week"
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay()); // Start of week (Sunday)
    startOfWeek.setHours(0, 0, 0, 0);

    const [total, pinned, recentlyAdded, languageStats, snippetsThisWeek, snippetsOverTime] = await Promise.all([
      Snippet.countDocuments({ userId }),
      Snippet.countDocuments({ userId, isPinned: true }),
      Snippet.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Snippet.aggregate([
        { $match: { userId } },
        { $group: { _id: "$language", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Snippet.countDocuments({ 
        userId, 
        createdAt: { $gte: startOfWeek } 
      }),
      Snippet.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } },
        { $limit: 30 } // Last 30 days
      ]),
    ]);

    return NextResponse.json({
      total,
      pinned,
      recentlyAdded,
      languageStats: languageStats.map((stat) => ({
        language: stat._id,
        count: stat.count,
      })),
      snippetsThisWeek,
      snippetsOverTime: snippetsOverTime.map((stat) => ({
        date: stat._id,
        count: stat.count,
      })),
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch stats" },
      { status: 500 }
    );
  }
}
