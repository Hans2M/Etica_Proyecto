import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { db, usuariosTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";

const router: IRouter = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const { username, email, password } = req.body as {
    username?: string;
    email?: string;
    password?: string;
  };

  if (!username?.trim() || !email?.trim() || !password) {
    res.status(400).json({ error: "Todos los campos son requeridos" });
    return;
  }
  if (username.trim().length < 3) {
    res.status(400).json({ error: "El nombre de usuario debe tener al menos 3 caracteres" });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    res.status(400).json({ error: "Email inválido" });
    return;
  }

  const existing = await db
    .select({ id: usuariosTable.id })
    .from(usuariosTable)
    .where(or(eq(usuariosTable.email, email.trim().toLowerCase()), eq(usuariosTable.username, username.trim())))
    .limit(1);

  if (existing.length > 0) {
    res.status(409).json({ error: "El nombre de usuario o email ya está en uso" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [usuario] = await db
    .insert(usuariosTable)
    .values({ username: username.trim(), email: email.trim().toLowerCase(), passwordHash })
    .returning();

  req.session.userId = usuario.id;

  const { passwordHash: _ph, ...safeUser } = usuario;
  res.status(201).json(safeUser);
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email?.trim() || !password) {
    res.status(400).json({ error: "Email y contraseña son requeridos" });
    return;
  }

  const [usuario] = await db
    .select()
    .from(usuariosTable)
    .where(eq(usuariosTable.email, email.trim().toLowerCase()))
    .limit(1);

  if (!usuario) {
    res.status(401).json({ error: "Credenciales incorrectas" });
    return;
  }

  const match = await bcrypt.compare(password, usuario.passwordHash);
  if (!match) {
    res.status(401).json({ error: "Credenciales incorrectas" });
    return;
  }

  req.session.userId = usuario.id;
  const { passwordHash: _ph, ...safeUser } = usuario;
  res.json(safeUser);
});

router.post("/auth/logout", (req, res): void => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.json({ ok: true });
  });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "No autenticado" });
    return;
  }

  const [usuario] = await db
    .select()
    .from(usuariosTable)
    .where(eq(usuariosTable.id, req.session.userId))
    .limit(1);

  if (!usuario) {
    req.session.destroy(() => {});
    res.status(401).json({ error: "Sesión inválida" });
    return;
  }

  const { passwordHash: _ph, ...safeUser } = usuario;
  res.json(safeUser);
});

export default router;
