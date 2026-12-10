use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("organizer_services", |table| {
            table.id();
            table.big_integer("organizer_id").index();
            table.string("service_category").length(50).index();
            table.string("name");
            table.string("category").nullable();
            table.text("description").nullable();
            table.double("price").default(0.0);
            table.string("unit").length(50).default("paket");
            table.boolean("available").default(true);
            table.text("details").nullable();
            table.string("image_url").nullable();
            table.text("metadata").nullable();
            table.timestamps();
        })
        .await
}
