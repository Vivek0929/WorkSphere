import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, FileText, Trash2, Upload } from 'lucide-react'
import { documentService } from '@/services/document.service'
import { projectService } from '@/services/project.service'
import { PERMISSIONS } from '@/constants/permissions'
import { DOCUMENT_CATEGORIES, DOCUMENT_VISIBILITIES } from '@/constants/roles'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useDebounce } from '@/hooks/useDebounce'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchInput } from '@/components/common/SearchInput'
import { FilterDropdown } from '@/components/common/FilterDropdown'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { FileUploader } from '@/components/common/FileUploader'
import { ConfirmDialog, FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import type { DocumentItem } from '@/types/models'
import { formatDate, formatFileSize } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

export function DocumentsListPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { hasPermission } = useAuth()
  const canReadProjects = hasPermission(PERMISSIONS.PROJECT_READ)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [visibility, setVisibility] = useState('')
  const [projectId, setProjectId] = useState(
    searchParams.get('project') || searchParams.get('projectId') || '',
  )
  const debouncedSearch = useDebounce(search)

  const [uploadOpen, setUploadOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [uploadCategory, setUploadCategory] = useState('general')
  const [uploadVisibility, setUploadVisibility] = useState('')
  const [uploadProjectId, setUploadProjectId] = useState(projectId)
  const [progress, setProgress] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null)

  const docsQuery = useQuery({
    queryKey: ['documents', { page, limit, search: debouncedSearch, category, visibility, projectId }],
    queryFn: () => {
      if (projectId) {
        return documentService.getProjectDocuments(projectId, {
          page,
          limit,
          search: debouncedSearch,
          category,
        })
      }
      return documentService.getDocuments({
        page,
        limit,
        search: debouncedSearch,
        category,
        visibility,
      })
    },
  })

  const projectsQuery = useQuery({
    queryKey: ['projects', 'options'],
    queryFn: () => projectService.getProjects({ limit: 100 }),
    enabled: canReadProjects,
    retry: false,
  })

  const uploadMutation = useMutation({
    mutationFn: () => {
      if (!file) throw new Error('Select a file to upload')
      return documentService.uploadDocument(
        {
          file,
          title: title || file.name,
          description: description || undefined,
          category: uploadCategory || undefined,
          visibility: uploadVisibility || undefined,
          project: uploadProjectId || undefined,
        },
        setProgress,
      )
    },
    onSuccess: () => {
      toast.success('Document uploaded')
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      setUploadOpen(false)
      setFile(null)
      setTitle('')
      setDescription('')
      setProgress(0)
      setUploadError(null)
    },
    onError: (err) => {
      setProgress(0)
      const message = normalizeApiError(err).message
      setUploadError(message)
      toast.error('Upload failed', message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => documentService.deleteDocument(id),
    onSuccess: () => {
      toast.success('Document deleted')
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error('Delete failed', normalizeApiError(err).message),
  })

  const columns: ColumnDef<DocumentItem>[] = [
    {
      key: 'name',
      header: 'Document',
      render: (doc) => {
        const projName = typeof doc.project === 'object' ? doc.project?.name : undefined
        return (
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <Link
                to={`/documents/${doc.id}`}
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-slate-900 hover:text-indigo-600"
              >
                {doc.title || doc.originalName}
              </Link>
              <p className="text-xs text-slate-500">
                {projName || doc.uploadedBy?.name || 'General'}
              </p>
            </div>
          </div>
        )
      },
    },
    {
      key: 'category',
      header: 'Category',
      render: (doc) => <Badge>{doc.category || 'general'}</Badge>,
    },
    {
      key: 'visibility',
      header: 'Visibility',
      render: (doc) => (
        <span className="text-xs capitalize text-slate-600">
          {doc.visibility || 'organization'}
        </span>
      ),
    },
    {
      key: 'size',
      header: 'Size',
      render: (doc) => <span className="text-xs text-slate-600">{formatFileSize(doc.size)}</span>,
    },
    {
      key: 'createdAt',
      header: 'Uploaded',
      render: (doc) => <span className="text-xs text-slate-500">{formatDate(doc.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (doc) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <PermissionGuard permission={PERMISSIONS.DOCUMENT_DOWNLOAD}>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Download document"
              onClick={() =>
                documentService
                  .downloadDocument(doc.id, doc.originalName || doc.title)
                  .catch((err) => toast.error('Download failed', normalizeApiError(err).message))
              }
            >
              <Download className="h-4 w-4 text-indigo-600" />
            </Button>
          </PermissionGuard>
          <PermissionGuard permission={PERMISSIONS.DOCUMENT_DELETE}>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Delete document"
              onClick={() => setDeleteTarget(doc)}
            >
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </PermissionGuard>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Document Library"
        description="Upload, preview, manage metadata, and download enterprise files."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Documents' }]}
        actions={
          <PermissionGuard permission={PERMISSIONS.DOCUMENT_UPLOAD}>
            <Button
              onClick={() => {
                setUploadError(null)
                setUploadOpen(true)
              }}
            >
              <Upload className="h-4 w-4" />
              Upload Document
            </Button>
          </PermissionGuard>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
          placeholder="Search documents..."
        />
        <div className="flex flex-wrap items-center gap-3">
          {canReadProjects && (
            <FilterDropdown
              label="Project"
              value={projectId}
              onChange={(v) => {
                setProjectId(v)
                setPage(1)
              }}
              options={(projectsQuery.data?.items ?? []).map((p) => ({
                label: p.name,
                value: p.id,
              }))}
            />
          )}
          <FilterDropdown
            label="Category"
            value={category}
            onChange={(v) => {
              setCategory(v)
              setPage(1)
            }}
            options={DOCUMENT_CATEGORIES.map((c) => ({
              label: c.charAt(0).toUpperCase() + c.slice(1),
              value: c,
            }))}
          />
          {!projectId && (
            <FilterDropdown
              label="Visibility"
              value={visibility}
              onChange={(v) => {
                setVisibility(v)
                setPage(1)
              }}
              options={DOCUMENT_VISIBILITIES.map((v) => ({
                label: v.charAt(0).toUpperCase() + v.slice(1),
                value: v,
              }))}
            />
          )}
        </div>
      </div>

      <DataTable
        data={docsQuery.data?.items ?? []}
        columns={columns}
        keyExtractor={(d) => d.id}
        isLoading={docsQuery.isLoading}
        error={docsQuery.error}
        onRetry={() => docsQuery.refetch()}
        pagination={docsQuery.data?.pagination}
        onPageChange={setPage}
        onLimitChange={(l) => {
          setLimit(l)
          setPage(1)
        }}
        onRowClick={(d) => navigate(`/documents/${d.id}`)}
        mobileCardRender={(doc) => (
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-900">
                {doc.title || doc.originalName}
              </p>
              <p className="text-xs text-slate-500">{formatFileSize(doc.size)}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation()
                documentService.downloadDocument(doc.id, doc.originalName || doc.title)
              }}
            >
              <Download className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      />

      <FormDialog open={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Document">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            uploadMutation.mutate()
          }}
          className="space-y-4"
        >
          <FormErrorAlert message={uploadError} />
          <FileUploader
            file={file}
            onFileSelect={(f) => {
              setFile(f)
              setUploadError(null)
            }}
            progress={progress}
            label="Click or drag a file to upload (max 10 MB)"
          />
          <Input
            label="Document Title"
            placeholder="Optional custom title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              options={DOCUMENT_CATEGORIES.map((c) => ({
                label: c.charAt(0).toUpperCase() + c.slice(1),
                value: c,
              }))}
            />
            <Select
              label="Visibility"
              placeholder="Default (Org or Project)"
              value={uploadVisibility}
              onChange={(e) => setUploadVisibility(e.target.value)}
              options={DOCUMENT_VISIBILITIES.map((v) => ({
                label: v.charAt(0).toUpperCase() + v.slice(1),
                value: v,
              }))}
            />
          </div>
          {canReadProjects && (
            <Select
              label="Project (optional)"
              placeholder="General Library"
              value={uploadProjectId}
              onChange={(e) => setUploadProjectId(e.target.value)}
              options={(projectsQuery.data?.items ?? []).map((p) => ({
                label: p.name,
                value: p.id,
              }))}
            />
          )}
          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!file} isLoading={uploadMutation.isPending}>
              Upload
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete Document"
        description={`Delete "${deleteTarget?.title || deleteTarget?.originalName}"?`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
