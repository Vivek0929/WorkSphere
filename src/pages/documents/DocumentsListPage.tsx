import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, FileText, Trash2, Upload } from 'lucide-react'
import { documentService } from '@/services/document.service'
import { projectService } from '@/services/project.service'
import { PERMISSIONS } from '@/constants/permissions'
import { useToast } from '@/context/ToastContext'
import { useDebounce } from '@/hooks/useDebounce'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchInput } from '@/components/common/SearchInput'
import { FilterDropdown } from '@/components/common/FilterDropdown'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { FileUploader } from '@/components/common/FileUploader'
import { ConfirmDialog, FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import type { DocumentItem } from '@/types/models'
import { formatDate, formatFileSize } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'

export function DocumentsListPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const toast = useToast()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState('')
  const [fileType, setFileType] = useState('')
  const [projectId, setProjectId] = useState(searchParams.get('projectId') || '')
  const debouncedSearch = useDebounce(search)

  const [uploadOpen, setUploadOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [uploadProjectId, setUploadProjectId] = useState(projectId)
  const [progress, setProgress] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null)

  const docsQuery = useQuery({
    queryKey: ['documents', { page, limit, search: debouncedSearch, fileType, projectId }],
    queryFn: () => {
      if (projectId) {
        return documentService.getProjectDocuments(projectId, {
          page,
          limit,
          search: debouncedSearch,
          fileType,
        })
      }
      return documentService.getDocuments({
        page,
        limit,
        search: debouncedSearch,
        fileType,
      })
    },
  })

  const projectsQuery = useQuery({
    queryKey: ['projects', 'options'],
    queryFn: () => projectService.getProjects({ limit: 100 }),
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
          projectId: uploadProjectId || undefined,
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
    },
    onError: (err) => {
      setProgress(0)
      toast.error('Upload failed', normalizeApiError(err).message)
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
      render: (doc) => (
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
              {doc.title || doc.name || doc.fileName}
            </Link>
            <p className="text-xs text-slate-500">
              {doc.project?.name || doc.uploadedBy?.name || 'General'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (doc) => (
        <span className="text-xs uppercase text-slate-600">
          {doc.fileType || doc.mimeType || 'File'}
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
          <PermissionGuard permission={PERMISSIONS.DOCUMENTS_DOWNLOAD}>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Download document"
              onClick={() =>
                documentService
                  .downloadDocument(doc.id, doc.fileName || doc.name)
                  .catch((err) => toast.error('Download failed', normalizeApiError(err).message))
              }
            >
              <Download className="h-4 w-4 text-indigo-600" />
            </Button>
          </PermissionGuard>
          <PermissionGuard permission={PERMISSIONS.DOCUMENTS_DELETE}>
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
          <PermissionGuard permission={PERMISSIONS.DOCUMENTS_UPLOAD}>
            <Button onClick={() => setUploadOpen(true)}>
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
          <FilterDropdown
            label="Type"
            value={fileType}
            onChange={(v) => {
              setFileType(v)
              setPage(1)
            }}
            options={[
              { label: 'PDF', value: 'pdf' },
              { label: 'Image', value: 'image' },
              { label: 'Spreadsheet', value: 'spreadsheet' },
              { label: 'Document', value: 'document' },
            ]}
          />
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
                {doc.title || doc.name || doc.fileName}
              </p>
              <p className="text-xs text-slate-500">{formatFileSize(doc.size)}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation()
                documentService.downloadDocument(doc.id, doc.fileName || doc.name)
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
          <FileUploader
            file={file}
            onFileSelect={setFile}
            progress={progress}
            label="Click or drag a file to upload"
          />
          <Input
            label="Document Title"
            placeholder="Optional custom title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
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
          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setUploadOpen(false)}>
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
        description={`Delete "${deleteTarget?.title || deleteTarget?.name}"?`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
