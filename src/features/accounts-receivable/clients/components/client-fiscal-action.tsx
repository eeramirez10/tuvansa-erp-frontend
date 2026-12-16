import { useState } from "react"
import { ClientFiscalDialog } from "@/features/accounts-receivable/clients/components/client-fiscal-dialog"
import { ClientFiscalVerificationDialog } from "@/features/accounts-receivable/clients/components/client-fiscal-verification-dialog"
import { useReadOnlyCompany } from "@/features/startup/multicia/active-company"
import { Button } from "@/shared/ui/button"
import { DesktopWindowIdentity } from "@/shared/ui/desktop-window-context"
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/shared/ui/alert-dialog"

export function ClientFiscalAction({ clientId }: { clientId: number }) {
  const readOnly = useReadOnlyCompany()
  const [confirm, setConfirm] = useState(false)
  const [editor, setEditor] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [verification, setVerification] = useState(false)
  return <>
    <Button className="w-full justify-start" size="xs" variant="outline" disabled={readOnly || editor || verification} title="Ctrl + clic para editar los datos fiscales" onClick={(event) => {
      if (event.ctrlKey) setConfirm(true)
      else setVerification(true)
    }}>Verifica fiscal</Button>
    {verification && <DesktopWindowIdentity id={`clients:${clientId}:fiscal-verification`}><ClientFiscalVerificationDialog clientId={clientId} onOpenChange={setVerification} /></DesktopWindowIdentity>}
    <AlertDialog open={confirm} onOpenChange={setConfirm}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>¿Desea actualizar los datos?</AlertDialogTitle><AlertDialogDescription>Se abrirán los datos fiscales del cliente para editarlos.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>No</AlertDialogCancel><AlertDialogAction onClick={() => { setConfirm(false); setEditor(true) }}>Yes</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    {editor && <DesktopWindowIdentity id={`clients:${clientId}:fiscal`}><ClientFiscalDialog clientId={clientId} onOpenChange={setEditor} onSaved={(text) => { setEditor(false); setMessage(text) }} /></DesktopWindowIdentity>}
    <AlertDialog open={message !== null} onOpenChange={(open) => { if (!open) setMessage(null) }}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Verifica fiscal</AlertDialogTitle><AlertDialogDescription>{message}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogAction onClick={() => setMessage(null)}>OK</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
    </AlertDialog>
  </>
}
