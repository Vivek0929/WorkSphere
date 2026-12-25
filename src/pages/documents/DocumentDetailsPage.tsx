import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Edit3, Eye } from 'lucide-react'
import { documentService } from '@/services/document.service'
import { PERMISSIONS } from '@/constants/permissions'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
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
    mutationFn: () => documentService.updateDocument(id, { title, description }),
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
  const mime = (doc.mimeType || doc.fileType || '').toLowerCase()
  const isImage = mime.includes('image') || /\.(png|jpe?g|gif|webp)$/i.test(doc.fileName || doc.name)
  const isPdf = mime.includes('pdf') || /\.pdf$/i.test(doc.fileName || doc.name)

  return (
    <div className="space-y-6">
      <PageHeader
        title={doc.title || doc.name}
        description={doc.description || 'Document metadata and file preview'}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Documents', to: '/documents' },
          { label: doc.title || doc.name },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(isImage || isPdf) && (
              <Button variant="outline" onClick={handlePreview} isLoading={loadingPreview}>
                <Eye className="h-4 w-4" />
                Load Preview
              </Button>
            )}
            <PermissionGuard permission={PERMISSIONS.DOCUMENTS_DOWNLOAD}>
              <Button
                variant="outline"
                onClick={() =>
                  documentService
                    .downloadDocument(doc.id, doc.fileName || doc.name)
                    .catch((err) => toast.error('Download failed', normalizeApiError(err).message))
                }
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
            </PermissionGuard>
            <PermissionGuard permission={PERMISSIONS.DOCUMENTS_UPDATE}>
              <Button
                onClick={() => {
                  setTitle(doc.title || doc.name || '')
                  setDescription(doc.description || '')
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
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">File Name</p>
            <p className="font-medium text-slate-900">{doc.fileName || doc.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Type</p>
            <p className="font-medium text-slate-900">{doc.mimeType || doc.fileType || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Size</p>
            <p className="font-medium text-slate-900">{formatFileSize(doc.size)}</p>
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
                alt={doc.title || doc.name}
                className="max-h-[560px] rounded-lg border border-slate-200 object-contain"
              />
            ) : (
              <iframe
                src={previewUrl}
                title={doc.title || doc.name}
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
          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>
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
