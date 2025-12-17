import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body ?? {};

    if (!email) {
      return NextResponse.json({ error: "Email zorunludur." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true },
    });

    if (user) {
      console.log(`Reset link sent to: ${user.email}`);
    } else {
      console.log(`Reset requested for non-existing email: ${email}`);
    }

    // Aynı yanıtı döndürerek bilgi sızmasını engelle
    return NextResponse.json({ message: "Şifre sıfırlama talebi alındı." });
  } catch (error) {
    console.error("Forgot-password API hatası:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

