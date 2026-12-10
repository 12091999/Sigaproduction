use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.string("first_name").default("Admin");
            table.string("last_name").default("Sigaproduction");
            table.string("timezone").default("Asia/Jakarta");
            table.string("locale").default("id");
            table.string("role").default("ADMIN");
        })
        .await?;

    tx.schema()
        .create("organizers", |table| {
            table.id();
            table.big_integer("account_id").default(1);
            table.string("name");
            table.string("email");
            table.string("currency").default("IDR");
            table.string("timezone").default("Asia/Jakarta");
            table.text("description").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("events", |table| {
            table.id();
            table.big_integer("organizer_id").index();
            table.big_integer("account_id").default(1);
            table.string("title");
            table.text("description").nullable();
            table.string("start_date").nullable();
            table.string("end_date").nullable();
            table.string("status").default("DRAFT");
            table.string("currency").default("IDR");
            table.string("timezone").default("Asia/Jakarta");
            table.timestamps();
        })
        .await
}
