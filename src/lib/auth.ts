
import { NextRequest, NextResponse } from "next/server";

export function checkApiKey(request: NextRequest) {
  const apiKey = request.headers.get("x-api-key");

  const validApiKey = process.env.API_KEY;

  if (!validApiKey) {
    return NextResponse.json(
      { success: false, message: "Server authentication is not configured" },
      { status: 500 }
    );
  }

  if (!apiKey || apiKey !== validApiKey) {
    return NextResponse.json(
      { success: false, message: "Unauthorized: Invalid or missing API key" },
      { status: 401 }
    );
  }

  return null;
}
