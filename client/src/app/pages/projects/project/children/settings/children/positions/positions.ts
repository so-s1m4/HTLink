import {Component, computed, inject, OnInit, signal} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {NgIcon} from '@ng-icons/core';
import {Icons} from '@core/types/icons.enum';
import {
  NotificationType,
  PositionType,
  ShortUserType,
  TagType,
} from '@core/types/types.constans';
import {ProjectsService} from '@core/services/projects.service';
import {MainService} from '@core/services/main.service';
import {ProfileService} from '@core/services/profile.service';
import {NotificationService} from '@core/services/notification.service';
import {ProjectLayoutService} from '@app/pages/projects/project/children/project-layout/project-layout-service';
import {Block} from '@shared/ui/block/block';
import {AppSelectComponent} from '@shared/ui/select/select';
import {Tag} from '@shared/ui/tag/tag';
import {ImgPipe} from '@shared/utils/img.pipe';

@Component({
  selector: 'app-positions',
  imports: [Block, ReactiveFormsModule, AppSelectComponent, Tag, NgIcon, ImgPipe],
  templateUrl: './positions.html',
  styleUrl: './positions.css',
})
export class Positions implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectsService = inject(ProjectsService);
  private readonly mainService = inject(MainService);
  private readonly profileService = inject(ProfileService);
  private readonly notificationService = inject(NotificationService);
  private readonly projectLayoutService = inject(ProjectLayoutService);

  protected readonly Icons = Icons;

  skills = signal<TagType[]>([]);
  positions = signal<PositionType[]>([]);
  isLoading = signal(false);
  isSaving = signal(false);
  isFormOpen = signal(false);
  editingPositionId = signal<string | null>(null);
  appliedPositionIds = signal<Set<string>>(new Set());

  project = computed(() => this.projectLayoutService.data());
  currentUser = computed(() => this.profileService.me$());
  isOwner = computed(() => {
    const project = this.project();
    const user = this.currentUser();
    return !!project && !!user && project.ownerId === user.id;
  });

  positionForm = new FormGroup({
    role: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(1000)],
    }),
    abilities: new FormControl<TagType[]>([], {nonNullable: true}),
  });

  async ngOnInit(): Promise<void> {
    await Promise.all([this.loadSkills(), this.loadPositions()]);
  }

  async loadSkills(): Promise<void> {
    this.skills.set((await this.mainService.getSkills()) ?? []);
  }

  async loadPositions(): Promise<void> {
    const projectId = this.getProjectId();
    if (!projectId) return;

    this.isLoading.set(true);
    try {
      this.positions.set(await this.projectsService.getProjectPositions(projectId));
    } catch (error) {
      console.error('Error loading positions:', error);
    } finally {
      this.isLoading.set(false);
    }
  }

  startCreate(): void {
    this.editingPositionId.set(null);
    this.resetForm();
    this.isFormOpen.set(true);
  }

  startEdit(position: PositionType): void {
    this.editingPositionId.set(position.id);
    this.positionForm.setValue({
      role: position.role,
      description: position.description,
      abilities: position.abilities ?? [],
    });
    this.isFormOpen.set(true);
  }

  cancelForm(): void {
    this.isFormOpen.set(false);
    this.editingPositionId.set(null);
    this.resetForm();
  }

  async savePosition(): Promise<void> {
    const projectId = this.getProjectId();
    if (!projectId || this.positionForm.invalid) {
      this.positionForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    const formValue = this.positionForm.getRawValue();
    const data = {
      role: formValue.role.trim(),
      description: formValue.description.trim(),
      abilities: formValue.abilities.map((ability) => ability.id),
    };

    try {
      const editingId = this.editingPositionId();
      const position = editingId
        ? await this.projectsService.updateProjectPosition(projectId, editingId, data)
        : await this.projectsService.createProjectPosition(projectId, data);

      this.upsertPosition(position);
      this.notificationService.addNotification(
        editingId ? 'Position updated' : 'Position created',
        NotificationType.Success
      );
      this.cancelForm();
    } catch (error) {
      console.error('Error saving position:', error);
    } finally {
      this.isSaving.set(false);
    }
  }

  async deletePosition(position: PositionType): Promise<void> {
    const projectId = this.getProjectId();
    if (!projectId) return;

    const isConfirmed = window.confirm(`Delete "${position.role}" position?`);
    if (!isConfirmed) return;

    try {
      await this.projectsService.deleteProjectPosition(projectId, position.id);
      this.positions.update((items) => items.filter((item) => item.id !== position.id));
      this.notificationService.addNotification('Position deleted', NotificationType.Success);
    } catch (error) {
      console.error('Error deleting position:', error);
    }
  }

  async setPositionOpen(position: PositionType, isOpen: boolean): Promise<void> {
    const projectId = this.getProjectId();
    if (!projectId) return;

    try {
      const updated = await this.projectsService.updateProjectPosition(projectId, position.id, {
        isOpen,
      });
      this.upsertPosition(updated);
    } catch (error) {
      console.error('Error updating position status:', error);
    }
  }

  async assignApplicant(position: PositionType, applicant: ShortUserType): Promise<void> {
    const projectId = this.getProjectId();
    if (!projectId) return;

    try {
      const updated = await this.projectsService.updateProjectPosition(projectId, position.id, {
        assignedUserId: applicant.id,
      });
      this.upsertPosition(updated);
      this.notificationService.addNotification('Applicant assigned', NotificationType.Success);
    } catch (error) {
      console.error('Error assigning applicant:', error);
    }
  }

  async unassignPosition(position: PositionType): Promise<void> {
    const projectId = this.getProjectId();
    if (!projectId) return;

    try {
      const updated = await this.projectsService.updateProjectPosition(projectId, position.id, {
        assignedUserId: null,
        isOpen: true,
      });
      this.upsertPosition(updated);
    } catch (error) {
      console.error('Error unassigning position:', error);
    }
  }

  async applyToPosition(position: PositionType): Promise<void> {
    const projectId = this.getProjectId();
    if (!projectId) return;

    try {
      const updated = await this.projectsService.applyToProjectPosition(projectId, position.id);
      this.upsertPosition(updated);
      this.appliedPositionIds.update((ids) => new Set(ids).add(position.id));
      this.notificationService.addNotification('Application sent', NotificationType.Success);
    } catch (error) {
      console.error('Error applying to position:', error);
    }
  }

  addAbility(event: {target: {value: string | number | null}}): void {
    const value = event.target.value;
    if (!value) return;

    const selectedId = String(value);
    const skill = this.skills().find((item) => item.id === selectedId);
    if (!skill) return;

    const currentAbilities = this.positionForm.controls.abilities.value;
    if (currentAbilities.some((ability) => ability.id === skill.id)) return;

    this.positionForm.controls.abilities.setValue([...currentAbilities, skill]);
  }

  removeAbility(skill: TagType): void {
    const currentAbilities = this.positionForm.controls.abilities.value;
    this.positionForm.controls.abilities.setValue(
      currentAbilities.filter((ability) => ability.id !== skill.id)
    );
  }

  toOptions(items: TagType[]) {
    return items.map((item) => ({label: item.name, value: item.id}));
  }

  userName(user: ShortUserType): string {
    const fullName = `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim();
    return fullName || user.mail || 'Unknown user';
  }

  avatarPath(user: ShortUserType): string {
    return user.photo_path ?? '';
  }

  formatDate(value: string): string {
    return new Date(value).toLocaleDateString('de-AT');
  }

  isApplied(position: PositionType): boolean {
    return this.appliedPositionIds().has(position.id);
  }

  private resetForm(): void {
    this.positionForm.reset({
      role: '',
      description: '',
      abilities: [],
    });
  }

  private upsertPosition(position: PositionType): void {
    this.positions.update((items) => {
      const index = items.findIndex((item) => item.id === position.id);
      if (index === -1) return [position, ...items];

      return items.map((item) => (item.id === position.id ? position : item));
    });
  }

  private getProjectId(): string | null {
    const routeProjectId = this.route.pathFromRoot
      .map((route) => route.snapshot.paramMap.get('project_id'))
      .find((id): id is string => !!id);

    return routeProjectId ?? this.projectLayoutService.projectId ?? this.project()?.id ?? null;
  }
}
