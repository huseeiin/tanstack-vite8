import { createFileRoute, Link, Outlet } from '@tanstack/solid-router'

export const Route = createFileRoute('/_pathlessLayout/_nested-layout')({
  component: LayoutComponent,
})

function LayoutComponent() {
  return (
    <div>
      <div>I'm a nested layout</div>
      <div class="flex gap-2 border-b">
        <Link
          activeProps={{
            class: 'font-bold',
          }}
          to="/route-a"
        >
          Go to route A
        </Link>
        <Link
          activeProps={{
            class: 'font-bold',
          }}
          to="/route-b"
        >
          Go to route B
        </Link>
      </div>
      <div>
        <Outlet />
      </div>
    </div>
  )
}
