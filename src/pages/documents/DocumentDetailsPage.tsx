import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Edit3, Eye } from 'lucide-react'
import { documentService } from '@/services/document.service'
import { PERMISSIONS } from '@/constants/permissions'
import { DOCUMENT_CATEGORIES, DOCUMENT_VISIBILITIES } from '@/constants/roles'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDateTime, formatFileSize } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'

export function DocumentDetailsPage() {
  const { id = '' } = useParams()
  const toast = useToast()
  const queryClient = useQueryClient()

  const [editOpen, setEditOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('general')
  const [visibility, setVisibility] = useState('organization')
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(false)

  const docQuery = useQuery({
    queryKey: ['documents', id],
    queryFn: () => documentService.getDocumentById(id),
    enabled: Boolean(id),
  })

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const updateMutation = useMutation({
    mutationFn: () =>
      documentService.updateDocument(id, {
        title,
        description,
        category,
        visibility,
      }),
    onSuccess: () => {
      toast.success('Document metadata updated')
      queryClient.invalidateQueries({ queryKey: ['documents', id] })
      setEditOpen(false)
    },
    onError: (err) => toast.error('Update failed', normalizeApiError(err).message),
  })

  const handlePreview = async () => {
    setLoadingPreview(true)
    try {
      const url = await documentService.fetchPreviewBlobUrl(id)
      setPreviewUrl(url)
    } catch (err) {
      toast.error('Preview unavailable', normalizeApiError(err).message)
    } finally {
      setLoadingPreview(false)
    }
  }

  if (docQuery.isLoading) return <LoadingSpinner />
  if (docQuery.error || !docQuery.data) {
    return <ErrorState error={docQuery.error} onRetry={() => docQuery.refetch()} />
  }

  const doc = docQuery.data
  const mime = (doc.mimeType || '').toLowerCase()
  const isImage = mime.includes('image') || /\.(png|jpe?g|gif|webp)$/i.test(doc.originalName || '')
  const isPdf = mime.includes('pdf') || /\.pdf$/i.test(doc.originalName || '')

  return (
    <div className="space-y-6">
      <PageHeader
        title={doc.title || doc.originalName}
        description={doc.description || 'Document metadata and file preview'}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Documents', to: '/documents' },
          { label: doc.title || doc.originalName },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(isImage || isPdf) && (
              <Button variant="outline" onClick={handlePreview} isLoading={loadingPreview}>
                <Eye className="h-4 w-4" />
                Load Preview
              </Button>
            )}
            <PermissionGuard permission={PERMISSIONS.DOCUMENT_DOWNLOAD}>
              <Button
                variant="outline"
                onClick={() =>
                  documentService
                    .downloadDocument(doc.id, doc.originalName || doc.title)
                    .catch((err) => toast.error('Download failed', normalizeApiError(err).message))
                }
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
            </PermissionGuard>
            <PermissionGuard permission={PERMISSIONS.DOCUMENT_UPDATE}>
              <Button
                onClick={() => {
                  setTitle(doc.title || doc.originalName || '')
                  setDescription(doc.description || '')
                  setCategory(doc.category || 'general')
                  setVisibility(doc.visibility || 'organization')
                  setEditOpen(true)
                }}
              >
                <Edit3 className="h-4 w-4" />
                Edit Metadata
              </Button>
            </PermissionGuard>
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Metadata</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Original File Name</p>
            <p className="font-medium text-slate-900">{doc.originalName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">MIME Type</p>
            <p className="font-medium text-slate-900">{doc.mimeType || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Size</p>
            <p className="font-medium text-slate-900">{formatFileSize(doc.size)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Category / Visibility</p>
            <p className="font-medium capitalize text-slate-900">
              {doc.category || 'general'} · {doc.visibility || 'organization'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Downloads</p>
            <p className="font-medium text-slate-900">{doc.downloadCount ?? 0}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Uploaded At</p>
            <p className="font-medium text-slate-900">{formatDateTime(doc.createdAt)}</p>
          </div>
        </CardContent>
      </Card>

      {previewUrl && (
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
          </CardHeader>
          <CardContent>
            {isImage ? (
              <img
                src={previewUrl}
                alt={doc.title || doc.originalName}
                className="max-h-[560px] rounded-lg border border-slate-200 object-contain"
              />
            ) : (
              <iframe
                src={previewUrl}
                title={doc.title || doc.originalName}
                className="h-[600px] w-full rounded-lg border border-slate-200"
              />
            )}
          </CardContent>
        </Card>
      )}

      <FormDialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit Document Metadata">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            updateMutation.mutate()
          }}
          className="space-y-4"
        >
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={DOCUMENT_CATEGORIES.map((c) => ({
                label: c.charAt(0).toUpperCase() + c.slice(1),
                value: c,
              }))}
            />
            <Select
              label="Visibility"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              options={DOCUMENT_VISIBILITIES.map((v) => ({
                label: v.charAt(0).toUpperCase() + v.slice(1),
                value: v,
              }))}
            />
          </div>
          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={updateMutation.isPending}>
              Save Metadata
            </Button>
          </div>
        </form>
      </FormDialog>
    </div>
  )
}
