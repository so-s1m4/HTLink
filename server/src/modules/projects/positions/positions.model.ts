import { HydratedDocument, model, Schema, Types } from "mongoose";

export interface IPosition {
    _id: Types.ObjectId;
    projectId: Types.ObjectId;
    ownerId: Types.ObjectId;
    role: string;
    description: string;
    abilities: Types.ObjectId[];
    applicants: Types.ObjectId[];
    assignedUserId: Types.ObjectId | null;
    isOpen: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export const positionSchema = new Schema<IPosition>({
    projectId: {
        type: Schema.Types.ObjectId,
        ref: "Project",
        required: true,
        index: true,
    },
    ownerId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    role: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100,
    },
    description: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000,
    },
    abilities: {
        type: [Schema.Types.ObjectId],
        ref: "Skill",
        required: false,
        default: [],
    },
    applicants: {
        type: [Schema.Types.ObjectId],
        ref: "User",
        required: false,
        default: [],
    },
    assignedUserId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: false,
        default: null,
    },
    isOpen: {
        type: Boolean,
        required: true,
        default: true,
        index: true,
    },
}, {
    timestamps: true,
});

positionSchema.index({ projectId: 1, isOpen: 1 });

export const Position = model<IPosition>("Position", positionSchema);
export type PositionDocument = HydratedDocument<IPosition>;
