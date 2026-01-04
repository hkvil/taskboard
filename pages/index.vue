<script setup lang="ts">
const { data: session, signOut } = process.client ? useAuth() : { data: ref(null), signOut: () => {} }

// State
const selectedProjectId = ref<number | null>(null);
const selectedTeamId = ref<number | null>(null);
const showNewProjectModal = ref(false);
const showNewTeamModal = ref(false);
const showProjectMembersModal = ref(false);
const showTeamMembersModal = ref(false);
const projectMembers = ref<any[]>([]);
const teamMembers = ref<any[]>([]);
const newMemberId = ref<string>('');
const newProjectName = ref('');
const newTeamName = ref('');
const showEditProjectModal = ref(false);
const showEditTeamModal = ref(false);
const editProjectName = ref('');
const editTeamName = ref('');
const showConfirmModal = ref(false);
const confirmMessage = ref('');
const confirmCallback = ref<(() => void) | null>(null);
const isLoading = ref(false);

const withLoading = async (fn: () => Promise<void>) => {
    isLoading.value = true;
    try {
        await fn();
    } finally {
        isLoading.value = false;
    }
};

// Form state
const newTodoText = ref('');
const newAssignee = ref<any>('');
const newPriority = ref('medium');
const newTags = ref<number[]>([]);
const newDueDate = ref('');

// Filter state
const searchQuery = ref('');
const filterAssignee = ref(''); // '' or 'me'
const filterTag = ref<number | ''>('');

// Profile state
const showProfileModal = ref(false);
const profileName = ref('');
const profileImage = ref('');

const openProfileModal = () => {
    if (session.value?.user) {
        profileName.value = session.value.user.name || '';
        profileImage.value = session.value.user.image || '';
        showProfileModal.value = true;
    }
};

const updateProfile = async () => {
    await withLoading(async () => {
        try {
            await $fetch('/api/users/me', {
                method: 'PUT',
                body: { name: profileName.value, image: profileImage.value }
            });
            // Force reload to update session info (simplest way for now)
            location.reload();
        } catch (e: any) {
             alert(e.data?.statusMessage || 'Failed to update profile');
        }
    });
};

const priorityOptions = ['low', 'medium', 'high'];
const columns = [
  { id: 'todo', label: 'To Do', color: 'slate' },
  { id: 'in-progress', label: 'In Progress', color: 'blue' },
  { id: 'review', label: 'Review', color: 'amber' },
  { id: 'done', label: 'Done', color: 'green' }
];

// Fetch data
const { data: projects, refresh: refreshProjects } = await useFetch('/api/projects');
const { data: teams, refresh: refreshTeams } = await useFetch(() => 
  selectedProjectId.value ? `/api/teams?project_id=${selectedProjectId.value}` : '/api/teams'
);
const { data: todos, refresh: refreshTodos } = await useFetch(() => {
  const params: any = {};
  if (selectedTeamId.value) params.team_id = selectedTeamId.value;
  if (searchQuery.value) params.search = searchQuery.value;
  if (filterAssignee.value === 'me' && session.value?.user?.id) params.assigneeId = session.value.user.id;
  if (filterTag.value) params.tagId = filterTag.value;
  
  // Use URLSearchParams to construct query string properly
  const queryString = new URLSearchParams(params).toString();
  return `/api/todos?${queryString}`;
});
const { data: users } = await useFetch('/api/users');
const { data: availableTags, refresh: refreshTags } = await useFetch('/api/tags');
console.log('Users:', users.value);

// Tag state
const showNewTagModal = ref(false);
const newTagName = ref('');
const newTagColor = ref('blue');
const pendingTagAction = ref<((tag: any) => void) | null>(null); // Callback after tag is created

const colorOptions = ['blue', 'red', 'green', 'yellow', 'purple', 'pink'];

// Helper for tags
// ... existing helpers ...
const getTagById = (id: number) => availableTags.value?.find((t: any) => t.id === id);
const getTagName = (id: number) => getTagById(id)?.name || 'Unknown';
const colorDotMap: any = { blue: '🔵', red: '🔴', green: '🟢', yellow: '🟡', purple: '🟣', pink: '🩷' };

const getTagColor = (id: number) => {
    const colorMap: any = { blue: '#3b82f6', red: '#ef4444', green: '#22c55e', yellow: '#eab308', purple: '#a855f7', pink: '#ec4899' };
    const tag = getTagById(id);
    return tag ? (colorMap[tag.color] || '#cbd5e1') : '#cbd5e1';
};

const getTagColorMap = (): Record<string, string> => ({ blue: '#3b82f6', red: '#ef4444', green: '#22c55e', yellow: '#eab308', purple: '#a855f7', pink: '#ec4899' });

const openNewTagModal = (callback?: (tag: any) => void) => {
    newTagName.value = '';
    newTagColor.value = 'blue';
    pendingTagAction.value = callback || null;
    showNewTagModal.value = true;
};

const createTag = async () => {
    if (!newTagName.value) return;
    
    await withLoading(async () => {
        try {
            const newTag = await $fetch('/api/tags', {
                method: 'POST',
                body: { name: newTagName.value, color: newTagColor.value }
            });
            await refreshTags();
            showNewTagModal.value = false;
            
            if (pendingTagAction.value && newTag) {
                pendingTagAction.value(newTag);
            }
        } catch (e: any) {
            alert(e.data?.statusMessage || 'Failed to create tag');
        }
    });
};

const createNewTag = async () => {
    openNewTagModal((newTag) => {
         if (newTag && newTag.id) {
             newTags.value.push(newTag.id);
        }
    });
};

const addTagToNewTodo = (event: any) => {
    const val = event.target.value;
    if (val === 'create') {
        createNewTag();
        event.target.value = "";
        return;
    }
    const id = parseInt(val);
    if (!newTags.value.includes(id)) {
        newTags.value.push(id);
    }
    event.target.value = "";
};

const removeTagFromNewTodo = (id: number) => {
    newTags.value = newTags.value.filter(t => t !== id);
};

// Project actions
const createProject = async () => {
  if (!newProjectName.value.trim()) return;
  await withLoading(async () => {
    await $fetch('/api/projects', { method: 'POST', body: { name: newProjectName.value } });
    newProjectName.value = '';
    showNewProjectModal.value = false;
    refreshProjects();
  });
};

const openEditProjectModal = (project: any) => {
    editProjectName.value = project.name;
    showEditProjectModal.value = true;
};

const updateProject = async () => {
    if (!selectedProjectId.value || !editProjectName.value) return;
    await withLoading(async () => {
        try {
            await $fetch(`/api/projects/${selectedProjectId.value}`, {
                method: 'PUT',
                body: { name: editProjectName.value } // Add color if needed
            });
            showEditProjectModal.value = false;
            refreshProjects();
        } catch (e: any) {
            alert(e.data?.statusMessage || 'Failed to update project');
        }
    });
};

const deleteProject = (id: number) => {
    confirmMessage.value = 'Are you sure you want to delete this project? This action cannot be undone.';
    confirmCallback.value = async () => {
        await withLoading(async () => {
            try {
                await $fetch(`/api/projects/${id}`, { method: 'DELETE' });
                selectedProjectId.value = null;
                selectedTeamId.value = null;
                refreshProjects();
                showConfirmModal.value = false;
            } catch (e: any) {
                alert(e.data?.statusMessage || 'Failed to delete project');
            }
        });
    };
    showConfirmModal.value = true;
};

const openEditTeamModal = (team: any) => {
    editTeamName.value = team.name;
    showEditTeamModal.value = true;
};

const updateTeam = async () => {
    if (!selectedTeamId.value || !editTeamName.value) return;
    await withLoading(async () => {
        try {
            await $fetch(`/api/teams/${selectedTeamId.value}`, {
                method: 'PUT',
                body: { name: editTeamName.value }
            });
            showEditTeamModal.value = false;
            refreshTeams();
        } catch (e: any) {
            alert(e.data?.statusMessage || 'Failed to update team');
        }
    });
};

const deleteTeam = (id: number) => {
    confirmMessage.value = 'Are you sure you want to delete this team?';
    confirmCallback.value = async () => {
        await withLoading(async () => {
            try {
                await $fetch(`/api/teams/${id}`, { method: 'DELETE' });
                selectedTeamId.value = null;
                refreshTeams();
                showConfirmModal.value = false;
            } catch (e: any) {
                alert(e.data?.statusMessage || 'Failed to delete team');
            }
        });
    };
    showConfirmModal.value = true;
};

const selectedProject = computed(() => projects.value?.find(p => p.id === selectedProjectId.value));
const selectedTeam = computed(() => teams.value?.find(t => t.id === selectedTeamId.value));

const fetchProjectMembers = async (id: number) => {
  const members = await $fetch(`/api/projects/${id}/members`);
  projectMembers.value = members || [];
};

const openProjectMembersModal = async (id: number) => {
  await fetchProjectMembers(id);
  showProjectMembersModal.value = true;
};

const addProjectMember = async () => {
    if (!newMemberId.value || !selectedProjectId.value) return;
    await withLoading(async () => {
        try {
            await $fetch(`/api/projects/${selectedProjectId.value}/members`, {
                method: 'POST',
                body: { userId: newMemberId.value }
            });
            await fetchProjectMembers(selectedProjectId.value!);
            newMemberId.value = '';
        } catch (e: any) {
            alert(e.data?.statusMessage || 'Failed to add member');
        }
    });
};

const removeProjectMember = (userId: string) => {
    if (!selectedProjectId.value) return;
    
    confirmMessage.value = 'Are you sure you want to remove this member?';
    confirmCallback.value = async () => {
        await withLoading(async () => {
            try {
                await $fetch(`/api/projects/${selectedProjectId.value}/members`, {
                    method: 'DELETE',
                    body: { userId }
                });
                await fetchProjectMembers(selectedProjectId.value!);
                showConfirmModal.value = false;
            } catch (e: any) {
                alert(e.data?.statusMessage || 'Failed to remove member');
            }
        });
    };
    showConfirmModal.value = true;
};

const selectProject = (id: number) => {
  selectedProjectId.value = id;
  selectedTeamId.value = null;
  refreshTeams();
};

// Team actions
const createTeam = async () => {
  if (!newTeamName.value.trim() || !selectedProjectId.value) return;
  await withLoading(async () => {
      await $fetch('/api/teams', { method: 'POST', body: { name: newTeamName.value, project_id: selectedProjectId.value } });
      newTeamName.value = '';
      showNewTeamModal.value = false;
      refreshTeams();
  });
};

const fetchTeamMembers = async (id: number) => {
  const members = await $fetch(`/api/teams/${id}/members`);
  teamMembers.value = members || [];
};

const openTeamMembersModal = async (id: number) => {
  await fetchTeamMembers(id);
  showTeamMembersModal.value = true;
};

const addTeamMember = async () => {
    if (!newMemberId.value || !selectedTeamId.value) return;
    await withLoading(async () => {
        try {
            await $fetch(`/api/teams/${selectedTeamId.value}/members`, {
                method: 'POST',
                body: { userId: newMemberId.value }
            });
            await fetchTeamMembers(selectedTeamId.value!);
            newMemberId.value = '';
        } catch (e: any) {
            alert(e.data?.statusMessage || 'Failed to add member');
        }
    });
};

const removeTeamMember = (userId: string) => {
    if (!selectedTeamId.value) return;

    confirmMessage.value = 'Are you sure you want to remove this member?';
    confirmCallback.value = async () => {
        await withLoading(async () => {
            try {
                await $fetch(`/api/teams/${selectedTeamId.value}/members`, {
                    method: 'DELETE',
                    body: { userId }
                });
                await fetchTeamMembers(selectedTeamId.value!);
                showConfirmModal.value = false;
            } catch (e: any) {
                alert(e.data?.statusMessage || 'Failed to remove member');
            }
        });
    };
    showConfirmModal.value = true;
};

const selectTeam = (id: number) => {
  selectedTeamId.value = id;
  refreshTodos();
};

// Todo actions
// Todo actions
const addTodo = async () => {
  if (!newTodoText.value.trim() || !selectedTeamId.value) return;
    await withLoading(async () => {
      await $fetch('/api/todos', {
        method: 'POST',
        body: {
          text: newTodoText.value,
          assignee: newAssignee.value?.id, // Send ID, not object
          priority: newPriority.value,
          tags: newTags.value,
          dueDate: newDueDate.value,
          team_id: selectedTeamId.value
        }
      });
      newTodoText.value = '';
      newAssignee.value = '';
      newPriority.value = 'medium';
      newTags.value = [];
      newDueDate.value = '';
      await refreshTodos();
    });
};

const updateStatus = async (id: number, newStatus: string) => {
  await withLoading(async () => {
      await $fetch(`/api/todos/${id}`, { method: 'PATCH', body: { status: newStatus } });
      refreshTodos();
  });
};

const deleteTodo = async (id: number) => {
  await withLoading(async () => {
      await $fetch(`/api/todos/${id}`, { method: 'DELETE' });
      refreshTodos();
  });
};

const getTodosByStatus = (status: string) => todos.value?.filter((t: any) => (t.status || 'todo') === status) || [];
const getBadgeColor = (p: string) => ({ high: 'error', medium: 'warning', low: 'success' }[p] || 'neutral');

// Drag and Drop
const draggedTaskId = ref<number | null>(null);

const onDragStart = (event: DragEvent, taskId: number) => {
  draggedTaskId.value = taskId;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.dropEffect = 'move';
  }
};

const onDrop = async (event: DragEvent, status: string) => {
  const taskId = draggedTaskId.value;
  if (!taskId) return;
  
  // Optimistic update or wait for server? Using existing updateStatus which refreshes
  await updateStatus(taskId, status);
  draggedTaskId.value = null;
};

// Task Detail Modal
const selectedTodo = ref<any>(null);
const todoComments = ref<any[]>([]);
const newCommentText = ref('');
const showTodoModal = ref(false);
const editDueDate = ref('');

const fetchComments = async (todoId: number) => {
    const data = await $fetch(`/api/todos/${todoId}/comments`);
    todoComments.value = data || [];
};

const addComment = async () => {
    if (!newCommentText.value.trim() || !selectedTodo.value) return;
    await withLoading(async () => {
        try {
            await $fetch(`/api/todos/${selectedTodo.value.id}/comments`, {
                method: 'POST',
                body: { text: newCommentText.value }
            });
            newCommentText.value = '';
            await fetchComments(selectedTodo.value.id);
        } catch (e: any) {
             alert(e.data?.statusMessage || 'Failed to add comment');
        }
    });
};

const deleteComment = async (commentId: number) => {
    if (!selectedTodo.value) return;
    if(!confirm('Delete comment?')) return;
    await withLoading(async () => {
        try {
            await $fetch(`/api/todos/${selectedTodo.value.id}/comments/${commentId}`, {
                method: 'DELETE'
            });
            await fetchComments(selectedTodo.value.id);
        } catch (e: any) {
             alert(e.data?.statusMessage || 'Failed to delete comment');
        }
    });
};

const formatDate = (dateInfo: string | Date) => {
    if(!dateInfo) return '';
    return new Date(dateInfo).toLocaleString();
};

const openTodoModal = async (todo: any) => {
    selectedTodo.value = todo;
    // selectedTodo.dueDate is ISO string, input type=date needs YYYY-MM-DD
    editDueDate.value = todo.dueDate ? new Date(todo.dueDate).toISOString().split('T')[0] : '';
    showTodoModal.value = true;
    await fetchComments(todo.id);
};

const addTagToSelectedTodo = async (event: any) => {
    const val = event.target.value;
    if (!selectedTodo.value) return;

    if (val === 'create') {
        openNewTagModal(async (newTag) => {
            if (newTag && newTag.id) {
                 await updateTodoTags([...selectedTodo.value.tags.map((t:any) => t.id), newTag.id]);
            }
        });
        event.target.value = "";
        return;
    }
    // ...
    
    const tagId = parseInt(val);
    const currentTagIds = selectedTodo.value.tags.map((t:any) => t.id);
    if (!currentTagIds.includes(tagId)) {
        await updateTodoTags([...currentTagIds, tagId]);
    }
    event.target.value = "";
};

const removeTagFromSelectedTodo = async (tagId: number) => {
    if (!selectedTodo.value) return;
    const currentTagIds = selectedTodo.value.tags.map((t:any) => t.id);
    await updateTodoTags(currentTagIds.filter((id: number) => id !== tagId));
};

const updateTodoTags = async (newTagIds: number[]) => {
    await withLoading(async () => {
        try {
             await $fetch(`/api/todos/${selectedTodo.value.id}`, {
                method: 'PATCH',
                body: { tags: newTagIds }
            });
            // Update local state by fetching fresh todo or manually updating
            // Simple way: refresh all todos to ensure consistency
             await refreshTodos(); 
             // Update selectedTodo ref from the refreshed list
             const updated = todos.value?.find((t: any) => t.id === selectedTodo.value.id);
             if (updated) selectedTodo.value = updated;
        } catch (e: any) {
            alert(e.data?.statusMessage || 'Failed to update tags');
        }
    });
};

const updateDueDate = async () => {
    if (!selectedTodo.value) return;
    await withLoading(async () => {
        try {
            await $fetch(`/api/todos/${selectedTodo.value.id}`, {
                method: 'PATCH',
                body: { dueDate: editDueDate.value ? new Date(editDueDate.value) : null }
            });
            // Update local state
            selectedTodo.value.dueDate = editDueDate.value;
            // Also refresh list to show on card
            await refreshTodos();
        } catch (e: any) {
            alert(e.data?.statusMessage || 'Failed to update due date');
        }
    });
};

const formattedUsers = computed(() => {
  return (users.value || []).map((u: any) => ({
    ...u,
    label: u.name || u.email || 'Unknown User'
  }));
});

const openProjectModal = () => {
  showNewProjectModal.value = true;
};
const openTeamModal = () => {
  showNewTeamModal.value = true;
};
</script>

<template>
  <div class="app-container">
    <div v-if="isLoading" class="loading-overlay">
        <div class="spinner"></div>
    </div>
    <!-- Sidebar -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <div class="logo">
          <span class="logo-icon">📋</span>
          <span class="logo-text">TaskBoard</span>
        </div>
        <div v-if="session?.user" class="user-profile">
          <img :src="session.user.image || 'https://ui-avatars.com/api/?name=' + session.user.name" class="avatar" />
          <div class="user-info">
            <div class="user-name">{{ session.user.name }}</div>
            <div class="flex gap-2">
                 <button class="logout-btn text-xs" @click="openProfileModal">Settings</button>
                 <button class="logout-btn text-xs" @click="signOut">Logout</button>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Projects Section -->
      <div class="section">
        <div class="section-header">
          <span>Projects</span>
          <div class="header-actions">
            <template v-if="selectedProjectId">
                <button class="icon-btn" @click.stop="openProjectMembersModal(selectedProjectId)" title="Members">👥</button>
                <template v-if="selectedProject?.userId === session?.user?.id">
                    <button class="icon-btn" @click.stop="openEditProjectModal(selectedProject)" title="Edit">✎</button>
                    <button class="icon-btn text-danger" @click.stop="deleteProject(selectedProjectId)" title="Delete">🗑️</button>
                </template>
            </template>
            <button class="add-btn" @click="openProjectModal">+</button>
          </div>
        </div>
        <div class="section-list">
          <div
            v-for="project in projects"
            :key="project.id"
            @click="selectProject(project.id)"
            :class="['list-item', { active: selectedProjectId === project.id }]"
          >
            <span class="item-dot" style="background: #6366f1"></span>
            {{ project.name }}
          </div>
          <div v-if="!projects?.length" class="empty-text">No projects yet</div>
        </div>
      </div>
      
      <!-- Teams Section -->
      <div v-if="selectedProjectId" class="section">
        <div class="section-header">
          <span>Teams</span>
          <div class="header-actions">
             <template v-if="selectedTeamId">
                <button class="icon-btn" @click.stop="openTeamMembersModal(selectedTeamId)" title="Members">👥</button>
                <!-- Check if current user is owner of the PROJECT the team belongs to -->
                 <template v-if="selectedProject?.userId === session?.user?.id">
                    <button class="icon-btn" @click.stop="openEditTeamModal(selectedTeam)" title="Edit">✎</button>
                    <button class="icon-btn text-danger" @click.stop="deleteTeam(selectedTeamId)" title="Delete">🗑️</button>
                </template>
            </template>
            <button class="add-btn" @click="openTeamModal">+</button>
          </div>
        </div>
        <div class="section-list">
          <div
            v-for="team in teams"
            :key="team.id"
            @click="selectTeam(team.id)"
            :class="['list-item', { active: selectedTeamId === team.id }]"
          >
            <span class="item-dot" style="background: #8b5cf6"></span>
            {{ team.name }}
          </div>
          <div v-if="!teams?.length" class="empty-text">No teams yet</div>
        </div>
      </div>
    </aside>

    <!-- Main Content -->
    <main class="main-content">
      <template v-if="selectedTeamId">
        <header class="page-header flex flex-col items-start gap-4 mb-6">
           <div class="flex items-center gap-2">
              <h1>{{ selectedProject?.name }} <span class="separator">/</span> {{ selectedTeam?.name }}</h1>
           </div>
           
           <!-- Filter Toolbar -->
           <div class="filter-toolbar flex flex-wrap gap-4 items-center bg-slate-800 p-3 rounded-lg w-full">
                <input v-model="searchQuery" placeholder="🔍 Search tasks..." class="form-input text-sm py-1" />
                
                <label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer select-none">
                    <input type="checkbox" :checked="filterAssignee === 'me'" @change="filterAssignee = filterAssignee === 'me' ? '' : 'me'" />
                    My Tasks
                </label>

                <select v-model="filterTag" class="form-select text-sm py-1 w-auto">
                    <option value="">All Tags</option>
                    <option v-for="tag in availableTags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
                </select>
           </div>
        </header>
        
        <!-- Add Task Form -->
        <div class="task-form">
          <div class="form-group flex-2">
            <label>Task Description</label>
            <input v-model="newTodoText" placeholder="What needs to be done?" class="form-input" @keyup.enter="addTodo" />
          </div>
          <div class="form-group">
            <label>Assignee</label>
            <select v-model="newAssignee" class="form-select">
              <option value="" disabled>Select Assignee</option>
              <option v-for="user in formattedUsers" :key="user.id" :value="user">
                {{ user.label }}
              </option>
            </select>
          </div>
          <div class="form-group">
            <label>Priority</label>
            <select v-model="newPriority" class="form-select">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div class="form-group">
            <label>Tags</label>
            <div class="tags-input-container">
                <select @change="addTagToNewTodo" class="form-select w-full">
                    <option value="" selected disabled>Add Tag...</option>
                    <option v-for="tag in availableTags" :key="tag.id" :value="tag.id">
                        {{ colorDotMap[tag.color] || '⚪' }} {{ tag.name }}
                    </option>
                    <option value="create">+ Create New Tag</option>
                </select>
            </div>
          </div>
          <div class="form-group">
            <label>Due Date</label>
            <input type="date" v-model="newDueDate" class="form-input" />
          </div>
          <button class="btn-primary self-end" @click="addTodo" :disabled="isLoading">
            {{ isLoading ? 'Adding...' : 'Add Task' }}
          </button>
        </div>

        <!-- Kanban Board -->
        <div class="kanban-board">
          <div v-for="col in columns" :key="col.id" class="kanban-column"
               @dragover.prevent
               @drop="onDrop($event, col.id)">
            <div class="column-header">
              <span>{{ col.label }}</span>
              <span class="count-badge">{{ getTodosByStatus(col.id).length }}</span>
            </div>
            <div class="column-cards">
              <div v-for="card in getTodosByStatus(col.id)" :key="card.id" class="task-card"
                   draggable="true"
                   @dragstart="onDragStart($event, card.id)"
                   @click="openTodoModal(card)">
                <div class="card-title">{{ card.text }}</div>
                <div class="card-badges flex-wrap">
                  <span :class="['badge', `badge-${card.priority}`]">{{ card.priority }}</span>
                  <span v-for="tag in card.tags" :key="tag.id" class="badge" :style="{ backgroundColor: getTagColor(tag.id), color: 'white' }">
                    {{ colorDotMap[tag.color] }} {{ tag.name }}
                  </span>
                </div>
                <div class="card-meta">
                   <span v-if="card._count?.comments" class="meta-item">
                      💬 {{ card._count.comments }}
                   </span>
                   <span class="meta-item text-xs">
                      🕒 {{ formatDate(card.updatedAt || card.createdAt).split(',')[0] }}
                   </span>
                   <span v-if="card.dueDate" :class="['meta-item', 'text-xs', new Date(card.dueDate) < new Date() && card.status !== 'done' ? 'text-danger' : '']">
                      📅 {{ new Date(card.dueDate).toLocaleDateString() }}
                   </span>
                </div>
                <div class="card-footer">
                  <span class="assignee-name">{{ card.assignee || 'Unassigned' }}</span>
                  <div class="card-actions">
                    <button class="action-btn action-delete" @click="deleteTodo(card.id)">×</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
      
      <template v-else>
        <div class="empty-state">
          <div class="empty-icon">🎯</div>
          <h2>Select a Team</h2>
          <p>Choose a project and team from the sidebar to view tasks</p>
        </div>
      </template>
    </main>
    
    <!-- Custom Modal: New Project -->
    <div v-if="showNewProjectModal" class="modal-overlay" @click.self="showNewProjectModal = false">
      <div class="modal-content">
        <h3 class="modal-title">Create New Project</h3>
        <input v-model="newProjectName" placeholder="Project name" class="form-input" autofocus @keyup.enter="createProject" />
        <div class="modal-actions">
          <button class="btn-ghost" @click="showNewProjectModal = false" :disabled="isLoading">Cancel</button>
          <button class="btn-primary" @click="createProject" :disabled="isLoading">
            {{ isLoading ? 'Creating...' : 'Create Project' }}
          </button>
        </div>
      </div>
    </div>
    
    <!-- Custom Modal: New Team -->
    <div v-if="showNewTeamModal" class="modal-overlay" @click.self="showNewTeamModal = false">
      <div class="modal-content">
        <h3 class="modal-title">Create New Team</h3>
        <input v-model="newTeamName" placeholder="Team name (e.g., Mobile Dev, Backend)" class="form-input" autofocus @keyup.enter="createTeam" />
        <div class="modal-actions">
          <button class="btn-ghost" @click="showNewTeamModal = false" :disabled="isLoading">Cancel</button>
          <button class="btn-primary" @click="createTeam" :disabled="isLoading">
             {{ isLoading ? 'Adding...' : 'Add Team' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Custom Modal: Project Members -->
    <div v-if="showProjectMembersModal" class="modal-overlay" @click.self="showProjectMembersModal = false">
      <div class="modal-content">
        <h3 class="modal-title">Project Members</h3>
        
        <div class="members-list">
          <div v-for="member in projectMembers" :key="member.id" class="member-item">
            <div class="member-info">
               <img v-if="member.user.image" :src="member.user.image" class="w-6 h-6 rounded-full mr-2" />
               <span>{{ member.user.name || member.user.email }}</span>
               <span class="badgex badge-neutral ml-2">{{ member.role }}</span>
            </div>
            <button class="btn-sm-danger" @click="removeProjectMember(member.user.id)">Remove</button>
          </div>
          <div v-if="!projectMembers.length" class="text-sm text-gray-500 mb-4">No members yet.</div>
        </div>

        <div class="add-member-section mt-4 pt-4 border-t border-slate-700">
            <h4 class="text-sm font-bold text-slate-400 mb-2">Add Member</h4>
            <div class="flex gap-2">
                <select v-model="newMemberId" class="form-select flex-1">
                    <option value="" disabled>Select User</option>
                    <option v-for="user in formattedUsers" :key="user.id" :value="user.id">
                        {{ user.label }}
                    </option>
                </select>
                <button class="btn-primary" @click="addProjectMember" :disabled="isLoading">
                    {{ isLoading ? 'Adding...' : 'Add' }}
                </button>
            </div>
        </div>

        <div class="modal-actions mt-6">
          <button class="btn-ghost" @click="showProjectMembersModal = false">Close</button>
        </div>
      </div>
    </div>

    <!-- Custom Modal: Team Members -->
    <div v-if="showTeamMembersModal" class="modal-overlay" @click.self="showTeamMembersModal = false">
      <div class="modal-content">
        <h3 class="modal-title">Team Members</h3>
        
        <div class="members-list">
          <div v-for="member in teamMembers" :key="member.id" class="member-item">
             <div class="member-info">
               <img v-if="member.user.image" :src="member.user.image" class="w-6 h-6 rounded-full mr-2" />
               <span>{{ member.user.name || member.user.email }}</span>
            </div>
            <button class="btn-sm-danger" @click="removeTeamMember(member.user.id)">Remove</button>
          </div>
           <div v-if="!teamMembers.length" class="text-sm text-gray-500 mb-4">No members yet.</div>
        </div>

         <div class="add-member-section mt-4 pt-4 border-t border-slate-700">
            <h4 class="text-sm font-bold text-slate-400 mb-2">Add Member</h4>
            <div class="flex gap-2">
                <select v-model="newMemberId" class="form-select flex-1">
                    <option value="" disabled>Select User</option>
                    <option v-for="user in formattedUsers" :key="user.id" :value="user.id">
                        {{ user.label }}
                    </option>
                </select>
                <button class="btn-primary" @click="addTeamMember" :disabled="isLoading">
                    {{ isLoading ? 'Adding...' : 'Add' }}
                </button>
            </div>
        </div>

        <div class="modal-actions mt-6">
          <button class="btn-ghost" @click="showTeamMembersModal = false">Close</button>
        </div>
      </div>
    </div>
    <!-- Custom Modal: Edit Project -->
    <div v-if="showEditProjectModal" class="modal-overlay" @click.self="showEditProjectModal = false">
      <div class="modal-content">
        <h3 class="modal-title">Edit Project</h3>
        <input v-model="editProjectName" placeholder="Project name" class="form-input" autofocus @keyup.enter="updateProject" />
        <div class="modal-actions">
          <button class="btn-ghost" @click="showEditProjectModal = false" :disabled="isLoading">Cancel</button>
          <button class="btn-primary" @click="updateProject" :disabled="isLoading">
            {{ isLoading ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Custom Modal: Edit Team -->
    <div v-if="showEditTeamModal" class="modal-overlay" @click.self="showEditTeamModal = false">
      <div class="modal-content">
        <h3 class="modal-title">Edit Team</h3>
        <input v-model="editTeamName" placeholder="Team name" class="form-input" autofocus @keyup.enter="updateTeam" />
        <div class="modal-actions">
          <button class="btn-ghost" @click="showEditTeamModal = false" :disabled="isLoading">Cancel</button>
          <button class="btn-primary" @click="updateTeam" :disabled="isLoading">
             {{ isLoading ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Custom Modal: Task Detail -->
    <div v-if="showTodoModal" class="modal-overlay" @click.self="showTodoModal = false">
      <div class="modal-content modal-lg">
        <div class="modal-header">
             <div class="flex justify-between items-start">
                 <div>
                    <h3 class="modal-title">{{ selectedTodo?.text }}</h3>
                    <span class="text-xs text-slate-500">
                        Created: {{ formatDate(selectedTodo?.createdAt) }}
                    </span>
                 </div>
                 <div class="flex flex-col items-end gap-1">
                    <label class="text-xs text-slate-500 font-bold uppercase">Due Date</label>
                    <input type="date" v-model="editDueDate" class="form-input py-1 px-2 text-xs w-auto" @change="updateDueDate" />
                 </div>
             </div>
        </div>
        
        <div class="modal-tags mt-4 border-b border-slate-700 pb-4">
             <h4 class="text-sm font-bold text-slate-400 mb-2">Tags</h4>
             <div class="flex flex-wrap gap-2 mb-2">
                <span v-for="tag in selectedTodo?.tags" :key="tag.id" class="badge" :style="{ backgroundColor: getTagColor(tag.id), color: 'white' }">
                    {{ tag.name }}
                    <button @click="removeTagFromSelectedTodo(tag.id)" class="ml-1 hover:text-red-200">×</button>
                </span>
             </div>
             <select @change="addTagToSelectedTodo" class="form-select text-xs w-auto">
                    <option value="" selected disabled>+ Add Tag...</option>
                    <option v-for="tag in availableTags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
                    <option value="create">+ Create New Tag</option>
            </select>
        </div>

        <div class="comments-section mt-4">
            <h4 class="text-sm font-bold text-slate-400 mb-2">Comments</h4>
            <div class="comments-list">
                <div v-for="comment in todoComments" :key="comment.id" class="comment-item">
                    <div class="comment-header">
                        <div class="flex items-center gap-2">
                             <img v-if="comment.user?.image" :src="comment.user.image" class="w-6 h-6 rounded-full" />
                             <span class="text-xs font-bold text-slate-300">{{ comment.user?.name || 'Unknown' }}</span>
                             <span class="text-xs text-slate-600">{{ formatDate(comment.createdAt) }}</span>
                        </div>
                        <button v-if="comment.userId === session?.user?.id" class="text-xs text-danger hover:underline" @click="deleteComment(comment.id)">Delete</button>
                    </div>
                    <div class="comment-body text-sm text-slate-300 mt-1">
                        {{ comment.text }}
                    </div>
                </div>
                 <div v-if="!todoComments.length" class="text-sm text-gray-500">No comments yet.</div>
            </div>

            <div class="add-comment mt-4">
                <textarea v-model="newCommentText" class="form-input w-full" rows="2" placeholder="Write a comment..." @keyup.ctrl.enter="addComment"></textarea>
                <button class="btn-primary mt-2 btn-sm" @click="addComment" :disabled="isLoading">Post Comment</button>
            </div>
        </div>

        <div class="modal-actions mt-6">
          <button class="btn-ghost" @click="showTodoModal = false">Close</button>
        </div>
      </div>
    </div>

    <div v-if="showProfileModal" class="modal-overlay" @click.self="showProfileModal = false">
      <div class="modal-content">
        <h3 class="modal-title">Edit Profile</h3>
        <div class="modal-body">
             <div class="form-group">
                <label>Name</label>
                <input v-model="profileName" class="form-input" />
             </div>
             <div class="form-group">
                <label>Avatar URL</label>
                <input v-model="profileImage" class="form-input" placeholder="https://..." />
             </div>
        </div>
        <div class="modal-actions">
          <button class="btn-ghost" @click="showProfileModal = false">Cancel</button>
          <button class="btn-primary" @click="updateProfile" :disabled="isLoading">Save & Reload</button>
        </div>
      </div>
    </div>
    
    <!-- New Tag Modal -->
    <div v-if="showNewTagModal" class="modal-overlay" @click.self="showNewTagModal = false">
      <div class="modal-content">
        <h3 class="modal-title">Create New Tag</h3>
        <div class="modal-body">
            <div class="form-group">
                <label>Tag Name</label>
                <input v-model="newTagName" class="form-input" placeholder="e.g. Bug, Feature" @keyup.enter="createTag"/>
            </div>
            <div class="form-group">
                <label>Color</label>
                <div class="flex gap-2 flex-wrap">
                    <button v-for="color in colorOptions" :key="color" 
                        :class="['w-6 h-6 rounded-full border-2', newTagColor === color ? 'border-white' : 'border-transparent']"
                        :style="{ backgroundColor: getTagColorMap()[color] }"
                        @click="newTagColor = color">
                    </button>
                </div>
            </div>
        </div>
        <div class="modal-actions">
          <button class="btn-ghost" @click="showNewTagModal = false">Cancel</button>
          <button class="btn-primary" @click="createTag" :disabled="isLoading">Create Tag</button>
        </div>
      </div>
    </div>

    <!-- Confirmation Modal -->
    <div v-if="showConfirmModal" class="modal-overlay" @click.self="showConfirmModal = false">
      <div class="modal-content">
        <h3 class="modal-title text-danger">Confirm Action</h3>
        <p class="mb-6 text-slate-300">{{ confirmMessage }}</p>
        <div class="modal-actions">
          <button class="btn-ghost" @click="showConfirmModal = false" :disabled="isLoading">Cancel</button>
          <button class="btn-danger" @click="confirmCallback?.()" :disabled="isLoading">
            {{ isLoading ? 'Processing...' : 'Confirm' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-container {
  display: flex;
  min-height: 100vh;
  background: #0f172a;
  font-family: system-ui, -apple-system, sans-serif;
}

/* Sidebar */
.sidebar {
  width: 280px;
  background: #1e293b;
  padding: 1.5rem;
  border-right: 1px solid #334155;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  margin-bottom: 2rem;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #334155;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 2px solid #4f46e5;
}

.user-details {
  flex: 1;
}

.user-name {
  font-size: 0.875rem;
  color: #f1f5f9;
  font-weight: 600;
  margin-bottom: 0.25rem;
}

.logout-btn {
  font-size: 0.75rem;
  color: #94a3b8;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  transition: color 0.15s;
}

.logout-btn:hover {
  color: #f87171;
}

.logo {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 2rem;
}

.logo-icon { font-size: 1.5rem; }

.logo-text {
  font-size: 1.25rem;
  font-weight: 700;
  background: linear-gradient(135deg, #6366f1, #a855f7);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.section { margin-bottom: 1.5rem; }

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #94a3b8;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.75rem;
}



.icon-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  padding: 0;
  opacity: 0.5;
  transition: opacity 0.2s;
}

.icon-btn:hover {
  opacity: 1;
}

.add-btn {
  width: 24px;
  height: 24px;
  border-radius: 4px;
  background: #334155;
  color: #94a3b8;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}

.add-btn:hover {
  background: #4f46e5;
  color: white;
}

.section-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.list-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.625rem 0.75rem;
  border-radius: 0.5rem;
  color: #e2e8f0;
  cursor: pointer;
  transition: all 0.15s;
}

.list-item:hover { background: #334155; }
.list-item.active { background: linear-gradient(135deg, #4f46e5, #7c3aed); }

.item-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.empty-text {
  color: #64748b;
  font-size: 0.875rem;
  padding: 0.5rem 0.75rem;
}

/* Main Content */
.main-content {
  flex: 1;
  padding: 2rem;
  height: 100vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.page-header h1 {
  font-size: 1.5rem;
  font-weight: 700;
  color: #f1f5f9;
  margin-bottom: 1.5rem;
}

.separator {
  color: #475569;
  margin: 0 0.5rem;
}

.task-form {
  display: flex;
  gap: 1rem;
  margin-bottom: 2.5rem;
  background: #1e293b;
  padding: 1.5rem;
  border-radius: 1rem;
  border: 1px solid #334155;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
}

.form-group label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.flex-2 { flex: 2; }

.self-end { align-self: flex-end; }

.form-input {
  padding: 0.75rem 1rem;
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 0.5rem;
  color: #f1f5f9;
  font-size: 0.875rem;
}

.form-input:focus {
  outline: none;
  border-color: #6366f1;
}

.task-input { flex: 2; }
.assignee-input { width: 150px; }

.form-select {
  padding: 0.75rem 1rem;
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 0.5rem;
  color: #f1f5f9;
  font-size: 0.875rem;
  cursor: pointer;
}

.btn-primary {
  padding: 0.75rem 1.5rem;
  background: linear-gradient(135deg, #6366f1, #7c3aed);
  border: none;
  border-radius: 0.5rem;
  color: white;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(99, 102, 241, 0.4);
}

.btn-ghost {
  padding: 0.75rem 1.5rem;
  background: transparent;
  border: 1px solid #334155;
  border-radius: 0.5rem;
  color: #94a3b8;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
}

.btn-ghost:hover {
  background: #334155;
  color: #f1f5f9;
}

/* Kanban Board */
.kanban-board {
  display: flex;
  gap: 1.5rem;
  flex: 1;
  min-height: 0;
  overflow-x: auto;
  padding-bottom: 0.5rem;
}

.kanban-column {
  flex: 1;
  min-width: 280px;
  background: #1e293b;
  border-radius: 0.75rem;
  padding: 1rem;
  border: 1px solid #334155;
  display: flex;
  flex-direction: column;
  max-height: 100%;
}

.column-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  color: #94a3b8;
  font-size: 0.875rem;
  font-weight: 600;
  text-transform: uppercase;
}

.count-badge {
  background: #334155;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.75rem;
}

.column-cards {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  padding-right: 0.5rem;
}

.task-card {
  background: #0f172a;
  border-radius: 0.5rem;
  padding: 1rem;
  border: 1px solid #334155;
  transition: all 0.15s;
}

.task-card:hover {
  border-color: #4f46e5;
  transform: translateY(-2px);
}

.card-title {
  font-weight: 500;
  color: #f1f5f9;
  margin-bottom: 0.75rem;
}

.card-badges {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.badge {
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
}

.badge-high { background: #fecaca; color: #dc2626; }
.badge-medium { background: #fed7aa; color: #ea580c; }
.badge-low { background: #bbf7d0; color: #16a34a; }
.badge-neutral { background: #e2e8f0; color: #475569; }

/* Card Metadata */
.card-meta {
    display: flex;
    gap: 0.75rem;
    margin-bottom: 0.75rem;
    font-size: 0.75rem;
    color: #64748b;
}

.meta-item {
    display: flex;
    align-items: center;
    gap: 0.25rem;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 0.75rem;
  border-top: 1px solid #334155;
}

.assignee-name {
  font-size: 0.75rem;
  color: #64748b;
}

.card-actions {
  display: flex;
  gap: 0.25rem;
}

.action-btn {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  background: #334155;
  color: #94a3b8;
  border: none;
  cursor: pointer;
  font-size: 0.875rem;
  transition: all 0.15s;
}

.action-btn:hover {
  background: #4f46e5;
  color: white;
}

.action-delete:hover {
  background: #dc2626;
}

/* Empty State */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #64748b;
  text-align: center;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.empty-state h2 {
  font-size: 1.5rem;
  color: #e2e8f0;
  margin-bottom: 0.5rem;
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: #1e293b;
  border-radius: 0.75rem;
  padding: 1.5rem;
  width: 100%;
  max-width: 400px;
  border: 1px solid #334155;
}

.modal-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #f1f5f9;
  margin-bottom: 1rem;
}

.modal-content .form-input {
  width: 100%;
  margin-bottom: 1rem;
}

.modal-content.modal-lg {
    max-width: 600px;
}

.modal-header {
    margin-bottom: 1rem;
    border-bottom: 1px solid #334155;
    padding-bottom: 0.5rem;
}

.text-xs { font-size: 0.75rem; }
.text-slate-500 { color: #64748b; }
.text-slate-300 { color: #cbd5e1; }
.text-slate-600 { color: #475569; }
.font-bold { font-weight: 700; }
.w-6 { width: 1.5rem; }
.h-6 { height: 1.5rem; }
.rounded-full { border-radius: 9999px; }
.flex { display: flex; }
.items-center { align-items: center; }
.gap-2 { gap: 0.5rem; }
.hover\:underline:hover { text-decoration: underline; }
.w-full { width: 100%; }
.mt-1 { margin-top: 0.25rem; }
.mt-2 { margin-top: 0.5rem; }

.comments-list {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    max-height: 300px;
    overflow-y: auto;
    margin-bottom: 1rem;
}

.comment-item {
    background: #0f172a;
    padding: 0.75rem;
    border-radius: 0.5rem;
    border: 1px solid #334155;
}

.comment-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.25rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.members-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    max-height: 200px;
    overflow-y: auto;
}

.member-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #0f172a;
    padding: 0.5rem;
    border-radius: 0.375rem;
}

.member-info {
    display: flex;
    align-items: center;
    font-size: 0.875rem;
    color: #f1f5f9;
}

.btn-sm-danger {
    font-size: 0.75rem;
    color: #f87171;
    background: none;
    border: 1px solid #334155;
    padding: 0.25rem 0.5rem;
    border-radius: 0.25rem;
    cursor: pointer;
}

.btn-sm-danger:hover {
    background: #f87171;
    color: white;
    border-color: #f87171;
}

.mt-4 { margin-top: 1rem; }
.pt-4 { padding-top: 1rem; }
.mb-2 { margin-bottom: 0.5rem; }
.mb-4 { margin-bottom: 1rem; }
.mt-6 { margin-top: 1.5rem; }
.ml-2 { margin-left: 0.5rem; }
.mr-2 { margin-right: 0.5rem; }
.gap-2 { gap: 0.5rem; }
.flex { display: flex; }
.flex-1 { flex: 1; }
.text-sm { font-size: 0.875rem; }
.font-bold { font-weight: 700; }
.text-slate-400 { color: #94a3b8; }
.text-gray-500 { color: #64748b; }
.border-t { border-top-width: 1px; }
.border-slate-700 { border-color: #334155; }
.w-6 { width: 1.5rem; }
.h-6 { height: 1.5rem; }
.rounded-full { border-radius: 9999px; }

.header-actions {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.text-danger { color: #f87171; }
.btn-danger {
  padding: 0.75rem 1.5rem;
  background: #dc2626;
  border: none;
  border-radius: 0.5rem;
  color: white;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}
.btn-danger:hover { background: #ef4444; }
.text-slate-300 { color: #cbd5e1; }
.mb-6 { margin-bottom: 1.5rem; }

.loading-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2000;
}

.spinner {
    width: 40px;
    height: 40px;
    border: 4px solid rgba(255, 255, 255, 0.3);
    border-radius: 50%;
    border-top-color: #6366f1;
    animation: spin 1s ease-in-out infinite;
}

@keyframes spin {
    to { transform: rotate(360deg); }
}

button:disabled {
    opacity: 0.7;
    cursor: not-allowed;
}

.tags-input-container {
    width: 100%;
}
</style>
