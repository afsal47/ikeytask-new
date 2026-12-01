# Comprehensive tenant to workspace migration script

$files = Get-ChildItem -Path src/modules -Recurse -Filter "*.ts"

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    
    # Skip if file is empty
    if ([string]::IsNullOrWhiteSpace($content)) { continue }
    
    # Fix method signatures - remove tenantId parameter
    $content = $content -replace "(\w+)\(([^)]*),\s*workspaceId:\s*number([^)]*)\)", '$1($2, workspaceId: number$3)'
    
    # Fix where clauses with multiple conditions
    $content = $content -replace "where:\s*\{\s*workspaceId,\s*workspaceId\s*\}", "where: { workspaceId }"
    
    # Fix remaining data blocks with tenantId
    $content = $content -replace "data:\s*\{\s*workspaceId,\s*\n", "data: {`n"
    
    # Fix select statements
    $content = $content -replace "select:\s*\{[^}]*workspaceId:\s*true,\s*\n", "select: {`n"
    
    # Remove duplicate workspaceId in where clauses
    $content = $content -replace "(\{[^}]*)workspaceId,\s+workspaceId", '$1workspaceId'
    
    Set-Content $file.FullName -Value $content -NoNewline
}

Write-Host "Fixed all tenant references"

