import type { RequestHandler } from 'express';
import * as users from '../services/user.service';

type ById = RequestHandler<{ id: string }>;

export const getMe: RequestHandler = (req, res) => {
  res.json({ data: req.user });
};

export const getUsers: RequestHandler = async (_req, res) => {
  res.json({ data: await users.listUsers() });
};

export const patchUserRole: ById = async (req, res) => {
  res.json({ data: await users.changeUserRole(req.params.id, req.body.role, req.user!) });
};

export const patchUserStatus: ById = async (req, res) => {
  res.json({ data: await users.changeUserStatus(req.params.id, req.body.status, req.user!) });
};

export const deleteUser: ById = async (req, res) => {
  await users.removeUser(req.params.id, req.user!);
  res.json({ data: { _id: req.params.id } });
};
