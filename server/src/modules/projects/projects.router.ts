import {Router} from "express";
import {ErrorWrapper} from "../../common/utils/utils.wrappers";
import ProjectsController from "./projects.controller";
import { upload } from "../../common/multer/multer.photo";
import JWTMiddleware from "../../common/middlewares/JWTMiddleware";

const projectsRouter = Router();

projectsRouter.post('/', JWTMiddleware, upload.array('image', 10), ErrorWrapper(ProjectsController.createProject));
projectsRouter.get('/', JWTMiddleware, ErrorWrapper(ProjectsController.list));
projectsRouter.get('/positions/open', JWTMiddleware, ErrorWrapper(ProjectsController.listOpenPositions));
projectsRouter.post('/:projectId/positions', JWTMiddleware, ErrorWrapper(ProjectsController.createPosition));
projectsRouter.get('/:projectId/positions', JWTMiddleware, ErrorWrapper(ProjectsController.listProjectPositions));
projectsRouter.post('/:projectId/positions/:positionId/apply', JWTMiddleware, ErrorWrapper(ProjectsController.applyToPosition));
projectsRouter.patch('/:projectId/positions/:positionId', JWTMiddleware, ErrorWrapper(ProjectsController.updatePosition));
projectsRouter.delete('/:projectId/positions/:positionId', JWTMiddleware, ErrorWrapper(ProjectsController.deletePosition));
//projectsRouter.get("/me", JWTMiddleware, ErrorWrapper(ProjectsController.getMyProjects));
projectsRouter.get("/:id", JWTMiddleware, ErrorWrapper(ProjectsController.getProjectById));
projectsRouter.patch("/:id", JWTMiddleware, upload.array('image', 10), ErrorWrapper(ProjectsController.updateProject))
projectsRouter.delete("/:id", JWTMiddleware, ErrorWrapper(ProjectsController.deleteProject));

export default projectsRouter;

