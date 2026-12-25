import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  DATABASE_ACCESS_COOKIE_NAME,
  SUPER_ADMIN_COOKIE_NAME,
  DATABASE_ACCESS_MAX_AGE,
  getDatabaseAccessToken,
  getSuperAdminAccessToken,
} from "@/lib/admin-auth";

const verifyPasswordSchema = z.object({
  password: z.string().min(1, { message: "Password wajib diisi." }),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = verifyPasswordSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Data tidak valid.";
      return NextResponse.json({ message: firstError }, { status: 400 });
    }

    const adminPassword = process.env.ADMIN_EDIT_PASSWORD;
    const superAdminPassword = process.env.SUPER_ADMIN_EDIT_PASSWORD;
    const isSecure = process.env.NODE_ENV === "production";

    // Jika memasukkan Super Admin Password
    if (superAdminPassword && parsed.data.password === superAdminPassword) {
      const superToken = getSuperAdminAccessToken();
      const adminToken = getDatabaseAccessToken() || superToken;

      const response = NextResponse.json({ message: "Password valid.", role: "SUPER_ADMIN" });
      if (superToken) {
        response.cookies.set({
          name: SUPER_ADMIN_COOKIE_NAME,
          value: superToken,
          httpOnly: true,
          sameSite: "lax",
          secure: isSecure,
          path: "/",
          maxAge: DATABASE_ACCESS_MAX_AGE,
        });
      }
      if (adminToken) {
        response.cookies.set({
          name: DATABASE_ACCESS_COOKIE_NAME,
          value: adminToken,
          httpOnly: true,
          sameSite: "lax",
          secure: isSecure,
          path: "/",
          maxAge: DATABASE_ACCESS_MAX_AGE,
        });
      }
      return response;
    }

    // Jika memasukkan Admin Password
    if (adminPassword && parsed.data.password === adminPassword) {
      const adminToken = getDatabaseAccessToken();
      const response = NextResponse.json({ message: "Password valid.", role: "ADMIN" });

      if (adminToken) {
        response.cookies.set({
          name: DATABASE_ACCESS_COOKIE_NAME,
          value: adminToken,
          httpOnly: true,
          sameSite: "lax",
          secure: isSecure,
          path: "/",
          maxAge: DATABASE_ACCESS_MAX_AGE,
        });
      }
      return response;
    }

    return NextResponse.json(
      { message: "Password admin salah." },
      { status: 401 },
    );
  } catch {
    return NextResponse.json(
      { message: "Terjadi kesalahan server saat verifikasi password." },
      { status: 500 },
    );
  }
}
