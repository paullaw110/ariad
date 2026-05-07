import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const prototypeQueue = [
  {
    name: "Collaboration + Roles",
    status: "In progress",
    focus: "permissions, approval flow, stakeholder model",
  },
  {
    name: "Outcome Overview",
    status: "Queued",
    focus: "goal framing, owner, risks, metrics",
  },
  {
    name: "Discovery Shell",
    status: "Queued",
    focus: "IA for interview, integrations, and dimensions",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-10 px-6 py-10 md:px-10">
        <section className="flex flex-col gap-6 rounded-3xl border bg-card p-8 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="space-y-4">
              <Badge variant="secondary" className="w-fit">
                Ariad prototype sandbox
              </Badge>
              <div className="space-y-2">
                <h1 className="text-4xl font-semibold tracking-tight">
                  Fast prototype environment for BSC product work.
                </h1>
                <p className="max-w-3xl text-base text-muted-foreground md:text-lg">
                  Built for translating Figma into clickable product surfaces quickly
                  with Next.js, Tailwind, and shadcn/ui-style components.
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <a
                href="https://ui.shadcn.com/docs/components/table"
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: "default" })}
              >
                shadcn docs
              </a>
              <a
                href="https://www.figma.com/"
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: "outline" })}
              >
                open Figma
              </a>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Prototype queue</CardTitle>
              <CardDescription>
                Keep the first pass focused on high-leverage product flows.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Focus</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prototypeQueue.map((item) => (
                    <TableRow key={item.name}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>{item.status}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {item.focus}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle>Starter stack</CardTitle>
              <CardDescription>
                Optimized for speed, component reuse, and easy deployment later.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <div className="rounded-2xl border bg-muted/30 p-4">
                <p className="font-medium text-foreground">Next.js App Router</p>
                <p>Fast local iteration and easy Cloudflare Pages path later.</p>
              </div>
              <div className="rounded-2xl border bg-muted/30 p-4">
                <p className="font-medium text-foreground">Tailwind CSS v4</p>
                <p>Quick styling with a token-friendly setup.</p>
              </div>
              <div className="rounded-2xl border bg-muted/30 p-4">
                <p className="font-medium text-foreground">shadcn/ui components</p>
                <p>
                  Button, Card, Input, Textarea, Table, Badge, Tabs, Dialog, and
                  Sheet are already installed.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
