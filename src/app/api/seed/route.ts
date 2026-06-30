import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const DEFAULT_CATEGORIES = [
  { name: "Food & Dining", color: "#F59E0B", children: ["Restaurants", "Groceries", "Coffee & Tea", "Food Delivery"] },
  { name: "Shopping", color: "#8B5CF6", children: ["Clothing", "Electronics", "Home & Garden", "Amazon"] },
  { name: "Transport", color: "#3B82F6", children: ["Gas", "Parking", "Public Transit", "Uber / Lyft", "Car Maintenance"] },
  { name: "Travel", color: "#00c8a0", children: ["Flights", "Hotels", "Vacation Rental", "Travel Insurance"] },
  { name: "Entertainment", color: "#EC4899", children: ["Streaming", "Movies", "Sports", "Events & Tickets"] },
  { name: "Health", color: "#EF4444", children: ["Pharmacy", "Doctor", "Gym", "Dental", "Mental Health"] },
  { name: "Housing", color: "#F97316", children: ["Rent / Mortgage", "Utilities", "Internet", "Insurance", "Repairs"] },
  { name: "Finance", color: "#14B8A6", children: ["Credit Card Payment", "Bank Fees", "Investment", "Taxes"] },
  { name: "Income", color: "#84CC16", children: ["Salary", "Freelance", "Refund", "Interest"] },
  { name: "Business", color: "#6B7280", children: ["Software & Tools", "Marketing", "Office", "Travel (Business)"] },
  { name: "Personal Care", color: "#A78BFA", children: ["Haircut", "Skincare", "Gym"] },
  { name: "Kids & Family", color: "#FB923C", children: ["Childcare", "Education", "Toys & Activities"] },
];

export async function POST() {
  const existing = await prisma.category.count();
  if (existing > 0) return NextResponse.json({ message: "Already seeded", count: existing });

  for (const cat of DEFAULT_CATEGORIES) {
    const parent = await prisma.category.create({
      data: { name: cat.name, color: cat.color },
    });
    for (const childName of cat.children) {
      await prisma.category.create({
        data: { name: childName, parentId: parent.id, color: cat.color },
      });
    }
  }

  const count = await prisma.category.count();
  return NextResponse.json({ seeded: true, count });
}
