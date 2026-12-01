
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { checkApiKey } from "@/lib/auth";
import { parsePhoneNumberFromString } from "libphonenumber-js";

// CREATE A NEW LEAD
export async function POST(request: NextRequest) {
  try {
    // 1. Check API key
    const authError = checkApiKey(request);

    if (authError) return authError;

    // 2. Read submitted data
    const body = await request.json();

    const {
      name,
      phone,
      email,
      source,
      budget,
      looking_for
    } = body;

    // 3. Check required fields
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof phone !== "string" ||
      !phone.trim() ||
      typeof source !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Name, phone and source are required"
        },
        { status: 400 }
      );
    }

    // 4. Validate email
    if (email !== undefined && email !== null) {
      if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ) {
        return NextResponse.json(
          { success: false, message: "Invalid email address" },
          { status: 400 }
        );
      }
    }

    // 5. Validate source
    const validSources = [
      "website",
      "instagram",
      "facebook",
      "phone",
      "referral"
    ];

    if (!validSources.includes(source)) {
      return NextResponse.json(
        { success: false, message: "Invalid lead source" },
        { status: 400 }
      );
    }

    // 6. Validate Canadian phone number
    const phoneNumber = parsePhoneNumberFromString(phone, "CA");

    if (
  !phoneNumber ||
  !phoneNumber.isValid() ||
  phoneNumber.country !== "CA"
) {
      return NextResponse.json(
        { success: false, message: "Invalid Canadian phone number" },
        { status: 400 }
      );
    }

    const normalizedPhone = phoneNumber.number;

    // 7. Validate optional budget
    if (
      budget !== undefined &&
      budget !== null &&
      (
        typeof budget !== "number" ||
        !Number.isFinite(budget) ||
        budget < 0
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Budget must be a non-negative number" },
        { status: 400 }
      );
    }

    if (
      looking_for !== undefined &&
      looking_for !== null &&
      typeof looking_for !== "string"
    ) {
      return NextResponse.json(
        { success: false, message: "looking_for must be text" },
        { status: 400 }
      );
    }

    // 8. Check for duplicate phone number
    const { data: existingLead, error: searchError } = await supabase
      .from("leads")
      .select("*")
      .eq("phone", normalizedPhone)
      .maybeSingle();

    if (searchError) throw searchError;

    if (existingLead) {
      return NextResponse.json(
        {
          success: false,
          message: "A lead with this phone number already exists",
          data: existingLead
        },
        { status: 409 }
      );
    }

    // 9. Save lead in Supabase
    const { data, error } = await supabase
      .from("leads")
      .insert({
        name: name.trim(),
        phone: normalizedPhone,
        email: email?.trim() || null,
        source,
        budget: budget ?? null,
        looking_for: looking_for?.trim() || null
      })
      .select()
      .single();

    if (error) {
  if (error.code === "23505") {
    return NextResponse.json(
      {
        success: false,
        message: "A lead with this phone number already exists"
      },
      { status: 409 }
    );
  }

  throw error;
}

    // 10. Return success response
    return NextResponse.json(
      {
        success: true,
        message: "Lead created successfully",
        data
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Create lead error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error"
      },
      { status: 500 }
    );
  }
}


// GET ALL LEADS WITH FILTERING AND PAGINATION
export async function GET(request: NextRequest) {
  try {
    // 1. Check API key
    const authError = checkApiKey(request);

    if (authError) return authError;

    // 2. Read query parameters
    const { searchParams } = new URL(request.url);

    const status = searchParams.get("status");
    const source = searchParams.get("source");

    const page = Number(searchParams.get("page") || 1);
    const limit = Number(searchParams.get("limit") || 10);

    // 3. Validate pagination
    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Page must be positive and limit must be between 1 and 100"
        },
        { status: 400 }
      );
    }

    // 4. Validate status
    const validStatuses = [
      "new",
      "contacted",
      "qualified",
      "closed_won",
      "closed_lost"
    ];

    if (status && !validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, message: "Invalid status filter" },
        { status: 400 }
      );
    }

    // 5. Validate source
    const validSources = [
      "website",
      "instagram",
      "facebook",
      "phone",
      "referral"
    ];

    if (source && !validSources.includes(source)) {
      return NextResponse.json(
        { success: false, message: "Invalid source filter" },
        { status: 400 }
      );
    }

    // 6. Calculate pagination range
    const start = (page - 1) * limit;
    const end = start + limit - 1;

    // 7. Build database query
    let query = supabase
      .from("leads")
      .select("*", { count: "exact" });

    if (status) {
      query = query.eq("status", status);
    }

    if (source) {
      query = query.eq("source", source);
    }

    // 8. Fetch leads from Supabase
    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .range(start, end);

    if (error) throw error;

    const totalRecords = count ?? 0;
    const totalPages = Math.ceil(totalRecords / limit);

    // 9. Return response
    return NextResponse.json({
      success: true,
      message: "Leads retrieved successfully",
      data,
      pagination: {
        currentPage: page,
        limit,
        totalRecords,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    console.error("Get leads error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error"
      },
      { status: 500 }
    );
  }
}

