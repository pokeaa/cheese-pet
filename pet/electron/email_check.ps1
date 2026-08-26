# 起司桌宠 - 读取/打开 Outlook 邮件
# 输出格式：
#   MAIL|<EntryID_base64>|<时间>|<发件人>|<主题>|<正文摘要>     (未读邮件)
#   RECENT|<EntryID_base64>|<时间>|<发件人>|<主题>|<正文摘要>    (最近邮件，用于测试预处理)
#   DONE|<未读数量>|<最近数量>                                    /   ERROR|错误信息
# 打开模式（传入 -OpenEntryID）：直接弹出 Outlook 中对应邮件
param([int]$RecentCount = 0, [string]$OpenEntryID = '')
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'

function B64($s) {
  if (-not $s) { return '' }
  return [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($s))
}
function FromB64($s) {
  if (-not $s) { return '' }
  return [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($s))
}

try {
  $outlook = New-Object -ComObject Outlook.Application
  $ns = $outlook.GetNamespace('MAPI')

  # 打开指定邮件模式
  if ($OpenEntryID) {
    $eid = FromB64 $OpenEntryID
    $m = $ns.GetItemFromID($eid)
    $m.Display($true)   # $true = 模态打开，确保用户看到
    Write-Output 'OPENED|OK'
    return
  }

  $inbox = $ns.GetDefaultFolder(6)   # 6 = olFolderInbox

  function CleanBody($raw) {
    if (-not $raw) { return '' }
    $t = $raw -replace "`r`n", ' '
    $t = $t -replace "`n", ' '
    $t = $t -replace "`r", ' '
    $t = $t -replace '\|', ' '
    if ($t.Length -gt 200) { $t = $t.Substring(0, 200) }
    return $t
  }
  function CleanSubject($raw) {
    if (-not $raw) { return '' }
    return ($raw -replace '\|', ' ')
  }
  function MailLine($prefix, $m) {
    $sender = ''
    try { $sender = $m.SenderName } catch { $sender = '' }
    if (-not $sender) { try { $sender = $m.SenderEmailAddress } catch { $sender = '' } }
    $time = ''
    try { $time = $m.ReceivedTime.ToString('yyyy-MM-dd HH:mm') } catch { $time = '' }
    $body1 = CleanBody($m.Body)
    $subj1 = CleanSubject($m.Subject)
    $eid = ''
    try { $eid = B64 $m.EntryID } catch { $eid = '' }
    return "$prefix|$eid|$time|$sender|$subj1|$body1"
  }

  # 先输出未读邮件
  $seen = @{}   # EntryID -> $true
  $unread = 0
  foreach ($m in $inbox.Items) {
    if ($m.UnRead -and $unread -lt 15) {
      try { $seen[$m.EntryID] = $true } catch {}
      Write-Output (MailLine 'MAIL' $m)
      $unread++
    }
  }

  # 再输出最近邮件（仅当请求时），用于测试预处理功能
  $recent = 0
  if ($RecentCount -gt 0) {
    try {
      $items = $inbox.Items
      $items.Sort("[ReceivedTime]", $true)   # 按接收时间降序
      $limit = [Math]::Min($RecentCount + 20, 50)
      $idx = 1
      while ($recent -lt $RecentCount -and $idx -le $items.Count -and $idx -le $limit) {
        $m = $items.Item($idx)
        $idx++
        if (-not $m) { continue }
        if ($m.UnRead) { continue }   # 未读已在上面的 MAIL| 输出
        try { if ($seen[$m.EntryID]) { continue } } catch {}
        Write-Output (MailLine 'RECENT' $m)
        $recent++
      }
    } catch {
      # 最近邮件失败不阻断，只减少可测试数量
    }
  }

  Write-Output "DONE|$unread|$recent"
} catch {
  Write-Output ("ERROR|" + $_.Exception.Message)
}
