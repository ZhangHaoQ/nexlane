/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { ChevronDown, ChevronRight, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SSE } from 'sse.js'

import { Dialog } from '@/components/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getFreshAuthHeaders } from '@/lib/api'
import dayjs from '@/lib/dayjs'

import { getRecentPayloadLogs } from '../api'
import type { PayloadLogEntry } from '../types'
import {
  formatPayloadBody,
  mergePayloadEntries,
  payloadEntryKey,
  payloadStatusVariant,
  PAYLOAD_LOG_VIEWER_MAX_ENTRIES,
} from './payload-log-utils'

const LIVE_STREAM_URL = '/api/payload_log/live'

type LiveEvent = Event & { data?: string }

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  loggingEnabled: boolean
}

export function PayloadLogViewerDialog(props: Props) {
  const { t } = useTranslation()
  const [entries, setEntries] = useState<PayloadLogEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [live, setLive] = useState(false)
  const [liveError, setLiveError] = useState(false)
  const [expandedKey, setExpandedKey] = useState<string | null>(null)

  const fetchRecent = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getRecentPayloadLogs()
      if (res.success && Array.isArray(res.data)) {
        setEntries((prev) => mergePayloadEntries(res.data, prev))
      }
    } catch {
      /* ignore */
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (props.open) {
      setEntries([])
      setExpandedKey(null)
      fetchRecent()
    } else {
      setLive(false)
    }
  }, [props.open, fetchRecent])

  useEffect(() => {
    if (!props.open || !live) return
    let cancelled = false
    let source: SSE | null = null

    const connect = async () => {
      const headers = await getFreshAuthHeaders()
      if (cancelled) return
      source = new SSE(LIVE_STREAM_URL, { headers, method: 'GET' })
      source.addEventListener('message', (event: LiveEvent) => {
        if (!event.data) return
        try {
          const entry = JSON.parse(event.data) as PayloadLogEntry
          setEntries((prev) => mergePayloadEntries([entry], prev))
        } catch {
          /* 忽略无法解析的行 */
        }
      })
      source.addEventListener('error', () => setLiveError(true))
      source.stream()
      // 先连 SSE 再拉 recent，合并去重，避免两调用之间的条目丢失
      fetchRecent()
    }

    setLiveError(false)
    connect()
    return () => {
      cancelled = true
      source?.close()
    }
  }, [props.open, live, fetchRecent])

  const renderBody = (
    body: string | undefined,
    truncated: boolean | undefined
  ) => {
    if (!body) return <span className='text-muted-foreground'>-</span>
    return (
      <div className='space-y-1'>
        {truncated && <Badge variant='outline'>{t('Truncated')}</Badge>}
        <pre className='bg-muted max-h-64 overflow-auto rounded-md p-2 text-xs break-all whitespace-pre-wrap'>
          {formatPayloadBody(body)}
        </pre>
      </div>
    )
  }

  return (
    <Dialog
      open={props.open}
      onOpenChange={props.onOpenChange}
      title={t('Payload Logs')}
      description={t(
        'Shows the latest {{count}} request/response payload entries kept in memory since the server started. Full history is in the log file.',
        { count: PAYLOAD_LOG_VIEWER_MAX_ENTRIES }
      )}
      contentClassName='flex max-h-[90vh] max-w-[calc(100%-2rem)] flex-col sm:max-w-[90vw] xl:max-w-[1400px]'
      contentHeight='min(75vh, 760px)'
      bodyClassName='flex h-full min-h-0 flex-col overflow-hidden'
    >
      <div className='flex h-full min-h-0 flex-col gap-3'>
        <div className='flex flex-wrap items-center gap-3'>
          <div className='flex items-center gap-2'>
            <Switch
              id='payload-log-live'
              checked={live}
              onCheckedChange={setLive}
            />
            <Label htmlFor='payload-log-live'>{t('Live mode')}</Label>
            {live && !liveError && (
              <span className='relative flex h-2 w-2'>
                <span className='bg-success absolute inline-flex h-full w-full animate-ping rounded-full opacity-75' />
                <span className='bg-success relative inline-flex h-2 w-2 rounded-full' />
              </span>
            )}
          </div>
          <Button
            variant='outline'
            size='sm'
            onClick={fetchRecent}
            disabled={loading}
          >
            {loading ? (
              <Spinner className='mr-1' />
            ) : (
              <RefreshCw className='mr-1' />
            )}
            {t('Refresh')}
          </Button>
          <span className='text-muted-foreground text-sm'>
            {t('{{count}} entries', { count: entries.length })}
          </span>
        </div>

        {!props.loggingEnabled && (
          <Alert>
            <AlertDescription>
              {t(
                'Payload logging is currently disabled. Enable it above to record new entries; entries shown here are from memory since the server started.'
              )}
            </AlertDescription>
          </Alert>
        )}
        {liveError && (
          <Alert variant='destructive'>
            <AlertDescription>
              {t('Live stream disconnected. Toggle live mode to reconnect.')}
            </AlertDescription>
          </Alert>
        )}

        <div className='min-h-0 flex-1 overflow-auto rounded-md border'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-8' />
                <TableHead>{t('Time')}</TableHead>
                <TableHead>{t('Status')}</TableHead>
                <TableHead>{t('Method')}</TableHead>
                <TableHead>{t('Path')}</TableHead>
                <TableHead>{t('Model')}</TableHead>
                <TableHead>{t('User')}</TableHead>
                <TableHead>{t('Token')}</TableHead>
                <TableHead>{t('Channel')}</TableHead>
                <TableHead>{t('Latency')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className='text-muted-foreground h-24 text-center'
                  >
                    {t('No payload log entries yet')}
                  </TableCell>
                </TableRow>
              ) : (
                entries.map((entry) => {
                  const key = payloadEntryKey(entry)
                  const expanded = expandedKey === key
                  return [
                    <TableRow
                      key={key}
                      className='cursor-pointer'
                      onClick={() => setExpandedKey(expanded ? null : key)}
                    >
                      <TableCell>
                        {expanded ? (
                          <ChevronDown className='h-4 w-4' />
                        ) : (
                          <ChevronRight className='h-4 w-4' />
                        )}
                      </TableCell>
                      <TableCell className='font-mono text-xs whitespace-nowrap'>
                        {dayjs(entry.time).format('HH:mm:ss.SSS')}
                      </TableCell>
                      <TableCell>
                        <Badge variant={payloadStatusVariant(entry.status)}>
                          {entry.status}
                        </Badge>
                      </TableCell>
                      <TableCell className='text-xs'>{entry.method}</TableCell>
                      <TableCell className='max-w-48 truncate font-mono text-xs'>
                        {entry.path}
                      </TableCell>
                      <TableCell className='max-w-32 truncate text-xs'>
                        {entry.model || '-'}
                        {entry.stream && (
                          <Badge variant='outline' className='ml-1'>
                            stream
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className='text-xs'>
                        {entry.user_id ?? '-'}
                      </TableCell>
                      <TableCell className='text-xs'>
                        {entry.token_id ?? '-'}
                      </TableCell>
                      <TableCell className='text-xs'>
                        {entry.channel_id ?? '-'}
                      </TableCell>
                      <TableCell className='text-xs whitespace-nowrap'>
                        {entry.latency_ms} ms
                      </TableCell>
                    </TableRow>,
                    expanded ? (
                      <TableRow key={`${key}-detail`}>
                        <TableCell colSpan={10} className='bg-muted/30'>
                          <div className='grid grid-cols-1 gap-3 p-2 lg:grid-cols-2'>
                            <div>
                              <p className='mb-1 text-xs font-medium'>
                                {t('Request Body')}
                              </p>
                              {renderBody(
                                entry.request_body,
                                entry.request_body_truncated
                              )}
                            </div>
                            <div>
                              <p className='mb-1 text-xs font-medium'>
                                {t('Response Body')}
                              </p>
                              {renderBody(
                                entry.response_body,
                                entry.response_body_truncated
                              )}
                            </div>
                          </div>
                          {(entry.error || entry.request_id) && (
                            <div className='text-muted-foreground space-y-1 px-2 pb-2 text-xs'>
                              {entry.request_id && (
                                <p>
                                  {t('Request ID')}: {entry.request_id}
                                </p>
                              )}
                              {entry.error && (
                                <p className='text-destructive'>
                                  {t('Error')}: {entry.error}
                                </p>
                              )}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ) : null,
                  ]
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </Dialog>
  )
}
