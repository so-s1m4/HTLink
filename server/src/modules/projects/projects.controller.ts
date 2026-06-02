import { NextFunction } from "express";
import ProjectsService from "./projects.service";
import type { Request, Response } from "express";
import { createProjectSchema } from "./dto/create.project.dto";
import {validationWrapper} from "../../common/utils/utils.wrappers";
import {statusSchema} from "./dto/status.dto";
import {ErrorWithStatus} from "../../common/middlewares/errorHandlerMiddleware";
import { updateProjectSchema } from "./dto/patch.project.dto";
import { listProjectsQuerySchema, ListProjectsQueryDto } from "./dto/list.projects.dto";
import PositionsService from "./positions/positions.service";
import { createPositionSchema, updatePositionSchema } from "./positions/positions.dto";

export default class ProjectsController{


    static async createProject(req: Request, res: Response, next: NextFunction) {

        const body = { ...req.body };
        if (body.skills !== undefined) {
            body.skills = Array.isArray(body.skills) ? body.skills : [body.skills];
        }
        
        const dto = validationWrapper(createProjectSchema, body);
        const userId = res.locals?.user?.userId;
        if (!userId) throw new ErrorWithStatus(401, "Authentication required");
        const files = (req.files as Express.Multer.File[]) || [];
        const project = await  ProjectsService.createProject(dto,userId, files);
        res.status(201).json({ project });
        
    }

    static async list(req: Request, res: Response, next: NextFunction) {
        const dto = validationWrapper(listProjectsQuerySchema, req.query);

        const response = await ProjectsService.listProjects(dto);

        res.status(200).json(response);
    }

    static async getProjectById(req: Request, res: Response, next: NextFunction) {
        const projectId = req.params.id;
        if (!projectId) throw new ErrorWithStatus(400, "Project ID is required");
        const project = await ProjectsService.getProjectById(projectId);
        res.status(200).json({ project });
                
    }

    static async createPosition(req: Request, res: Response, next: NextFunction) {
        const projectId = req.params.projectId;
        if (!projectId) throw new ErrorWithStatus(400, "Project ID is required");
        const userId = res.locals?.user?.userId;
        if (!userId) throw new ErrorWithStatus(401, "Authentication required");

        const body = { ...req.body };
        if (body.abilities !== undefined) {
            body.abilities = Array.isArray(body.abilities) ? body.abilities : [body.abilities];
        }

        const dto = validationWrapper(createPositionSchema, body);
        const position = await PositionsService.createPosition(projectId, userId, dto);
        res.status(201).json({ position });
    }

    static async listProjectPositions(req: Request, res: Response, next: NextFunction) {
        const projectId = req.params.projectId;
        if (!projectId) throw new ErrorWithStatus(400, "Project ID is required");
        const userId = res.locals?.user?.userId;
        if (!userId) throw new ErrorWithStatus(401, "Authentication required");

        const positions = await PositionsService.listProjectPositions(projectId, userId);
        res.status(200).json({ positions });
    }

    static async listOpenPositions(req: Request, res: Response, next: NextFunction) {
        const positions = await PositionsService.listOpenPositions();
        res.status(200).json({ positions });
    }

    static async applyToPosition(req: Request, res: Response, next: NextFunction) {
        const projectId = req.params.projectId;
        const positionId = req.params.positionId;
        if (!projectId) throw new ErrorWithStatus(400, "Project ID is required");
        if (!positionId) throw new ErrorWithStatus(400, "Position ID is required");
        const userId = res.locals?.user?.userId;
        if (!userId) throw new ErrorWithStatus(401, "Authentication required");

        const position = await PositionsService.applyToPosition(projectId, positionId, userId);
        res.status(200).json({ position });
    }

    static async updatePosition(req: Request, res: Response, next: NextFunction) {
        const projectId = req.params.projectId;
        const positionId = req.params.positionId;
        if (!projectId) throw new ErrorWithStatus(400, "Project ID is required");
        if (!positionId) throw new ErrorWithStatus(400, "Position ID is required");
        const userId = res.locals?.user?.userId;
        if (!userId) throw new ErrorWithStatus(401, "Authentication required");

        const body = { ...req.body };
        if (body.abilities !== undefined) {
            body.abilities = Array.isArray(body.abilities) ? body.abilities : [body.abilities];
        }

        const dto = validationWrapper(updatePositionSchema, body);
        const position = await PositionsService.updatePosition(projectId, positionId, userId, dto);
        res.status(200).json({ position });
    }

    static async deletePosition(req: Request, res: Response, next: NextFunction) {
        const projectId = req.params.projectId;
        const positionId = req.params.positionId;
        if (!projectId) throw new ErrorWithStatus(400, "Project ID is required");
        if (!positionId) throw new ErrorWithStatus(400, "Position ID is required");
        const userId = res.locals?.user?.userId;
        if (!userId) throw new ErrorWithStatus(401, "Authentication required");

        await PositionsService.deletePosition(projectId, positionId, userId);
        res.status(200).json({ message: "Position deleted successfully" });
    }



    static async getOwnerProjects(req: Request, res: Response, next: NextFunction) {

        const paramId = req.params.id;
        if (!paramId) throw new ErrorWithStatus(400, "Owner ID is required");

        let ownerId = paramId;

        if (paramId === "me") {
            const userId = res.locals?.user?.userId;

            if (!userId) throw new ErrorWithStatus(401, "Authentication required");
            ownerId = userId;
        }

        const dto = validationWrapper(listProjectsQuerySchema, req.query);
        const projects = await ProjectsService.listProjects({ ownerId, ...dto });
        res.status(200).json({ projects });
    }

    static async updateProject(req: Request, res: Response, next: NextFunction) {

        const body = { ...req.body };
        if (body.skills !== undefined) {
            body.skills = Array.isArray(body.skills) ? body.skills : [body.skills];
        }

        const dto = validationWrapper(updateProjectSchema, body);
        const userId =  res.locals?.user?.userId;

        const projectId = req.params.id;
        if (!projectId) throw new ErrorWithStatus(400, "Project ID is required");

        const project = await  ProjectsService.updateProject(projectId, dto, userId);
        res.status(200).json({ project });

    }

    static async deleteProject(req: Request, res: Response, next: NextFunction) {
        const user = res.locals?.user;
        const projectId = req.params.id;
        if (!projectId) throw new ErrorWithStatus(400, "Project ID is required");
        await ProjectsService.deleteProject(projectId, user?.userId);
        res.status(200).json({ message: "Project deleted successfully" });
    }



}
