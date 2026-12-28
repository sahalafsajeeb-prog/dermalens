import { getAdmin } from "@/lib/server/admin";

/** Deletes the signed-in person's account: profile photo first, then the user, which removes every row they own. */
export async function DELETE(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return Response.json({ error: "Sign in first." }, { status: 401 });
  const admin = getAdmin();
  if (!admin) return Response.json({ error: "Account deletion isn't set up on this server yet." }, { status: 503 });

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: "Your sign-in has expired. Sign in again, then retry." }, { status: 401 });

  const photo = await admin.storage.from("avatars").remove([`${data.user.id}/avatar.jpg`]);
  if (photo.error) return Response.json({ error: "Your account couldn't be deleted. Nothing was removed; try again." }, { status: 502 });
  const removed = await admin.auth.admin.deleteUser(data.user.id);
  if (removed.error) return Response.json({ error: "Your account couldn't be fully deleted. Please try again." }, { status: 502 });
  return Response.json({ ok: true });
}
