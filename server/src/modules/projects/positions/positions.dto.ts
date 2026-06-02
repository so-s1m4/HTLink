import Joi from "joi";

export type CreatePositionDto = {
    role: string;
    description: string;
    abilities: string[];
}

export const createPositionSchema = Joi.object<CreatePositionDto>({
    role: Joi.string().trim().max(100).required(),
    description: Joi.string().trim().max(1000).required(),
    abilities: Joi.array().items(Joi.string()).default([]),
});

export type UpdatePositionDto = {
    role?: string;
    description?: string;
    abilities?: string[];
    assignedUserId?: string | null;
    isOpen?: boolean;
}

export const updatePositionSchema = Joi.object<UpdatePositionDto>({
    role: Joi.string().trim().max(100).optional(),
    description: Joi.string().trim().max(1000).optional(),
    abilities: Joi.array().items(Joi.string()).optional(),
    assignedUserId: Joi.string().allow(null).optional(),
    isOpen: Joi.boolean().optional(),
});
