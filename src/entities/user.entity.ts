import { defineEntity, type EventArgs, type InferEntity, p } from "@mikro-orm/core";
import * as bcrypt from "bcrypt";

const SALT_ROUNDS = 10;

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

function isPasswordHashed(password: string): boolean {
  return /^\$2[aby]\$/.test(password);
}

export const UserSchema = defineEntity({
  name: "User",
  properties: {
    id: p.integer().primary(),
    username: p.string(),
    password: p.string(),
    email: p.string().nullable(),
    createdAt: p.datetime().onCreate(() => new Date()),
    updatedAt: p
      .datetime()
      .onCreate(() => new Date())
      .onUpdate(() => new Date()),
  },
});

export type IUser = InferEntity<typeof UserSchema>;
export type User = IUser;

UserSchema.addHook("beforeCreate", async ({ entity }: EventArgs<IUser>) => {
  if (entity.password) {
    entity.password = await hashPassword(entity.password);
  }
});

UserSchema.addHook("beforeUpdate", async ({ entity }: EventArgs<IUser>) => {
  if (entity.password && !isPasswordHashed(entity.password)) {
    entity.password = await hashPassword(entity.password);
  }
});
