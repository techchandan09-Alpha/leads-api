
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { checkApiKey } from "@/lib/auth";

// GET ONE LEAD BY ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Check API key
    const authError = checkApiKey(request);

    if (authError) return authError;

    // 2. Get lead ID from URL
    const { id } = await params;

    // 3. Validate UUID
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid lead ID" },
        { status: 400 }
      );
    }

    // 4. Find lead in Supabase
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;

    // 5. Check whether lead exists
    if (!data) {
      return NextResponse.json(
        { success: false, message: "Lead not found" },
        { status: 404 }
      );
    }

    // 6. Return lead
    return NextResponse.json({
      success: true,
      message: "Lead retrieved successfully",
      data
    });

  } catch (error) {
    console.error("Get lead by ID error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}


// UPDATE LEAD STATUS AND/OR ADD A NOTE
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Check API key
    const authError = checkApiKey(request);

    if (authError) return authError;

    // 2. Get lead ID
    const { id } = await params;

    // 3. Validate UUID
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid lead ID" },
        { status: 400 }
      );
    }

    // 4. Read request body
    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON body" },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Request body must be an object" },
        { status: 400 }
      );
    }

    const { status, note } = body;

    // 5. Check that at least one field is provided
    if (status === undefined && note === undefined) {
      return NextResponse.json(
        { success: false, message: "Provide a status or note to update" },
        { status: 400 }
      );
    }

    // 6. Validate status
    const validStatuses = [
      "new",
      "contacted",
      "qualified",
      "closed_won",
      "closed_lost"
    ];

    if (status !== undefined && !validStatuses.includes(status)) {
      return NextResponse.json(
        { success: false, message: "Invalid lead status" },
        { status: 400 }
      );
    }

    // 7. Validate note
    if (
      note !== undefined &&
      (typeof note !== "string" || !note.trim())
    ) {
      return NextResponse.json(
        { success: false, message: "Note must be non-empty text" },
        { status: 400 }
      );
    }

    // 8. Find existing lead
    const { data: existingLead, error: findError } = await supabase
      .from("leads")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (findError) throw findError;

    if (!existingLead) {
      return NextResponse.json(
        { success: false, message: "Lead not found" },
        { status: 404 }
      );
    }

    // 9. Check allowed status transitions
    const allowedTransitions: Record<string, string[]> = {
      new: ["contacted"],
      contacted: ["qualified", "closed_lost"],
      qualified: ["closed_won", "closed_lost"],
      closed_won: [],
      closed_lost: []
    };

    if (
      status !== undefined &&
      status !== existingLead.status &&
      !allowedTransitions[existingLead.status]?.includes(status)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot change status from ${existingLead.status} to ${status}`
        },
        { status: 400 }
      );
    }

    // 10. Update lead information
    if (status !== undefined || note !== undefined) {
      const updateData: {
        updated_at: string;
        status?: string;
      } = {
        updated_at: new Date().toISOString()
      };

      if (status !== undefined) {
        updateData.status = status;
      }

      const { error: updateError } = await supabase
        .from("leads")
        .update(updateData)
        .eq("id", id);

      if (updateError) throw updateError;
    }

    // 11. Save note separately
    let savedNote = null;

    if (note !== undefined) {
      const { data: noteData, error: noteError } = await supabase
        .from("lead_notes")
        .insert({
          lead_id: id,
          note: note.trim()
        })
        .select()
        .single();

      if (noteError) throw noteError;

      savedNote = noteData;
    }

    // 12. Get updated lead
    const { data: updatedLead, error: updatedError } = await supabase
      .from("leads")
      .select("*")
      .eq("id", id)
      .single();

    if (updatedError) throw updatedError;

    return NextResponse.json({
      success: true,
      message: "Lead updated successfully",
      data: updatedLead,
      note: savedNote
    });

  } catch (error) {
    console.error("Update lead error:", error);

    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
