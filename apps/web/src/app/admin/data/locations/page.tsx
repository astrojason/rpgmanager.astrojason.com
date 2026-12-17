"use client";

import AdminPage, { AdminLoading, crudPageProps } from "@/components/admin/AdminPage";
import { AdminList, AdminRow, RowActions, RowMeta, RowTitle } from "@/components/admin/AdminList";
import { EmptyState } from "@/components/admin/AdminPanels";
import { useListArrowNav } from "@/hooks/useListArrowNav";
import { flattenLocations, stripExteriorLabel } from "@/utils/locations";
import LocationDetail from "./LocationDetail";
import LocationForm from "./LocationForm";
import { useLocationCrud } from "./useLocationCrud";

export default function LocationsManagementPage() {
  const crud = useLocationCrud();
  // Nested locations are imported from the vault, so only top-level rows are editable here.
  const topLevelIds = new Set(crud.items.map((l) => l.id));
  const term = crud.searchTerm.toLowerCase();
  const entries = flattenLocations(crud.items).filter(({ location }) =>
    [location.name, location.teaser, location.detail].some((text) => text?.toLowerCase().includes(term)));
  const selected = crud.selected;

  useListArrowNav({ items: entries.map((e) => e.location), selected, getId: (l) => l.id, dataAttr: "data-location-id", onSelect: crud.handleView });

  if (crud.loading) return <AdminLoading label="Loading Locations…" />;

  return (
    <AdminPage
      {...crudPageProps(crud)}
      eyebrow="Behind the Screen · Places"
      title="Locations"
      subtitle="Towns, cities, and landmarks — the places that shape the journey."
      actions={
        <button className="grim-btn is-ember" onClick={() => crud.handleCreate({ id: `location-${Date.now()}`, name: "", teaser: "", detail: "", hidden: false })}>
          + Chart Location
        </button>
      }
      list={
        <AdminList search={crud.searchTerm} onSearch={crud.setSearchTerm} placeholder="Search locations…" emptyText="No locations found." isEmpty={entries.length === 0}>
          {entries.map(({ location, depth }) => {
            const isSelected = selected?.id === location.id;
            return (
              <AdminRow key={location.id} data-location-id={location.id} selected={isSelected} onSelect={() => crud.handleView(location)}
                indent={`${1 + depth}rem`}
                actions={topLevelIds.has(location.id)
                  ? <RowActions onEdit={() => crud.handleEdit(location)} onDelete={() => crud.handleDelete(location)} />
                  : <span className="grim-chip text-xs" title="Imported from the vault; edit it there">vault</span>}>
                <RowTitle selected={isSelected}>{location.name}</RowTitle>
                <RowMeta>{stripExteriorLabel(location.teaser)}</RowMeta>
                {location.hidden && <span className="grim-chip is-dead text-xs mt-1">hidden</span>}
              </AdminRow>
            );
          })}
        </AdminList>
      }
    >
      {crud.isCreating || crud.isEditing ? (
        <LocationForm crud={crud} />
      ) : selected ? (
        <LocationDetail location={selected} readOnly={!topLevelIds.has(selected.id)} onEdit={() => crud.handleEdit(selected)} onDelete={() => crud.handleDelete(selected)} />
      ) : (
        <EmptyState icon="✠" title="No location selected" text="Select a location from the list to view its details, or chart a new one." />
      )}
    </AdminPage>
  );
}
