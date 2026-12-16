import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function DataError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="rounded-2xl border border-destructive/30 bg-card p-8 text-center">
      <h1 className="font-display text-2xl">Ma’lumotlarni yuklab bo‘lmadi</h1>
      <p className="mt-2 text-sm text-muted-foreground">Ulanishni tekshirib, qayta urinib ko‘ring.</p>
      <Button className="mt-6" onClick={() => { router.invalidate(); reset(); }}>Qayta yuklash</Button>
    </div>
  );
}

export function DataNotFound() {
  return (
    <div className="rounded-2xl border border-border bg-card p-8 text-center">
      <h1 className="font-display text-2xl">Ma’lumot topilmadi</h1>
      <p className="mt-2 text-sm text-muted-foreground">U o‘chirilgan yoki sizda ruxsat yo‘q.</p>
    </div>
  );
}
