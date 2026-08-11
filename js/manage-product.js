$(document).ready(function () {
  csrfToken = $('meta[name="csrf-token"]').attr("content");

  const dataTables = {}; // Object to store DataTable instances

  // Initialize the default table when the page loads
  dataTables["all"] = initializeDataTable(
    "#all-table",
    "api/product/manage-products",
    csrfToken,
    "all",
    base_url
  );

  $('a[data-bs-toggle="tab"]').on("shown.bs.tab", function (e) {
    var activatedTab = $(e.target).attr("href").substring(1); // Get the ID of the activated tab

    // The table ID should follow the convention: <tabID>-table
    var tableSelector = `#${activatedTab}-table`;

    if (!dataTables[activatedTab]) {
      // Initialize the DataTable if it hasn't been initialized yet
      dataTables[activatedTab] = initializeDataTable(
        tableSelector, // Table selector based on tab ID
        "api/product/manage-products", // URL can remain same or be dynamic if needed
        csrfToken,
        activatedTab, // Tab-specific data if needed
        base_url
      );
    } else {
      // Refresh the DataTable if it's already initialized
      dataTables[activatedTab].ajax.reload();
    }
  });

  // Function to render status badges
  function renderBadge(data, badgeMap, defaultBadge) {
    return badgeMap[data] || defaultBadge;
  }

  // Function to define columns
  function getProductTableColumns(base_url) {
    const statusBadgeMap = {
      sold: '<span class="badge badge-sm bg-success rounded-pill d-inline">Sold</span>',
      cancelled:
        '<span class="badge badge-sm bg-danger rounded-pill d-inline">Cancelled</span>',
      pending:
        '<span class="badge badge-sm bg-warning rounded-pill d-inline">Pending</span>',
      draft:
        '<span class="badge badge-sm bg-secondary rounded-pill d-inline">Draft</span>',
      active:
        '<span class="badge badge-sm bg-primary rounded-pill d-inline">Active</span>',
    };

    // Define status badge mapping
    const stockBadgeMap = {
      t: '<span class="badge badge-sm bg-success rounded-pill d-inline">In Stock</span>',
      f: '<span class="badge badge-sm bg-danger rounded-pill d-inline">Out of Stock</span>',
    };

    return [
      {
        data: "id",
        orderable: false,
        searchable: false,
        render: (data) =>
          `<input type="checkbox" class="rowCheckbox" value="${data}" />`,
      },
      {
        data: "title",
        render: (data, type, row) => {
          //xurl = fetchProductMainImage(row.id);
          const baseImagePath = `${base_url}uploads/products/${row.image_url}`;
          const fallbackImagePath = `${base_url}images/no-image.svg`;

          // Check if the image exists and assign the correct image path
          const imagePath = imageExists(baseImagePath)
            ? baseImagePath
            : fallbackImagePath;

          return `
              <div class="product-info d-flex align-items-center">
                  <img src="${imagePath}" alt="${row.title}" class="rounded-circle me-2" style="width: 45px; height: 45px; object-fit: cover;">
                  <div>
                      <a href="${base_url}/product/${row.sku}">${row.sku.toUpperCase()}</a>
                      <div>${row.title}</div>
                  </div>
              </div>
          `;
        },
      },
      {
        data: "price",
        searchable: false,
        render: (data) => {
          return "£" + data;
        },
      },
      {
        data: "quantity",
        searchable: false,
        render: (data) => {
          return  data;
        },
      },
      
      {
        data: "date_posted",
        searchable: false,
        render: (data) => (data ? timeago.format(new Date(data)) : "N/A"),
      },
      {
        data: "status",
        searchable: false,
        render: (data) =>
          renderBadge(
            data,
            statusBadgeMap,
            '<span class="badge badge-sm bg-danger">N/A</span>'
          ),
      },
      {
        data: "availability",
        searchable: false,
        render: (data) =>
          renderBadge(
            data,
            stockBadgeMap,
            '<span class="badge badge-sm bg-danger">N/A</span>'
          ),
      },

      {
        data: null,
        orderable: false,
        searchable: false,
        render: (data, type, row) => `
        <a href="${base_url}/product/${row.sku}" class="btn btn-sm btn-outline-primary">
          <i class="fas fa-eye"></i>
        </a>
        <a href="${base_url}/mykentswap/product/edit/${row.id}" class="btn btn-sm btn-outline-secondary">
          <i class="fas fa-edit"></i>
        </a>
        <button class="btn btn-sm btn-outline-danger delete-item-btn" data-item-id="${row.id}">
          <i class="fas fa-trash"></i>
        </button>`,
      },
    ];
  }

  //a

  function initializeDataTable(
    selector,
    url,
    csrfToken,
    tabSelector,
    base_url
  ) {
    $(selector).html(`
      <thead>
        <tr>
          <th scope="col"><input type="checkbox" id="selectAll"></th>
          <th scope="col">Name</th>
          <th scope="col">Price</th>
          <th scope="col">Quantity</th>
          <th class="" scope="col">Date</th>
          <th scope="col">Status</th>
          <th scope="col">Availability</th>
          <th scope="col">Action</th>
        </tr>
      </thead>
    `);
    // Initialize the DataTable
    return $(selector).DataTable({
      processing: true,
      serverSide: true,
      responsive: true,
      order: [[0, "desc"]],
      //stateSave: true,
      //buttons: [{ extend: "print" }, { extend: "pdfHtml5" }],
      ajax: {
        url: base_url + url,
        type: "POST",
        headers: { "X-Requested-With": "XMLHttpRequest" },
        data: (d) => {
          d[csrf] = csrfToken;
          d.tab = tabSelector;
          return d;
        },
      },
      dom: '<"d-flex justify-content-between align-items-center mb-3"<"bulkDeleteContainer"><"dataTables_length"l>><"d-flex justify-content-left mt-3 mb-3"f>tip',
      columns: getProductTableColumns(base_url),
      scrollX: true,
      // columnDefs: [
      //   { targets: 2, visible: false },
      //   { targets: 3, visible: false },
      // ],
      initComplete: function () {
        $(".bulkDeleteContainer").html(`
          <button id="bulkDeleteBtn" class="btn btn-sm btn-danger" disabled>
            Bulk Delete
          </button>`);
      },
    });
  }

  // Select All Checkbox
  $("#selectAll").on("change", function () {
    $(".rowCheckbox").prop("checked", $(this).prop("checked"));
    toggleBulkDeleteButton();
  });

  // Individual Checkbox Change
  $(document).on("change", ".rowCheckbox", function () {
    const allChecked =
      $(".rowCheckbox:checked").length === $(".rowCheckbox").length;
    $("#selectAll").prop("checked", allChecked);
    toggleBulkDeleteButton();
  });

  // Enable/Disable Bulk Delete Button
  function toggleBulkDeleteButton() {
    $("#bulkDeleteBtn").prop(
      "disabled",
      $(".rowCheckbox:checked").length === 0
    );
  }

  // Bulk Delete Functionality
  $(document).on("click", "#bulkDeleteBtn", function () {
    const selectedIds = $(".rowCheckbox:checked")
      .map(function () {
        return $(this).val();
      })
      .get();

    if (selectedIds.length === 0) {
      return;
    }

    if (
      confirm(`Are you sure you want to delete ${selectedIds.length} item?`)
    ) {
      $.ajax({
        url: base_url + "api/product/bulk-delete",
        type: "POST",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
        },
        data: {
          csrf: csrfToken,
          ids: selectedIds,
        },
        success: function (response) {
          if (response.status === "success") {
            toastr.success("Selected items deleted successfully.");
            tbid = "#" + $(".mytabitem").attr("id") + "-table";
            $(`${tbid}`).DataTable().ajax.reload();
            //dataTables.ajax.reload(null, false);
          } else {
            toastr.error(
              response.message || "Failed to delete selected items."
            );
          }
        },
        error: function () {
          toastr.error("An error occurred. Please try again.");
        },
      });
    }
  });

  // Delete Single product

  $(document).on("click", ".delete-item-btn", function () {
    const productId = $(this).data("item-id");

    if (confirm("Are you sure you want to delete this item?")) {
      $.ajax({
        url: base_url + "api/product/delete",
        type: "POST",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
        },
        data: {
          csrf: csrfToken,
          id: productId,
        },
        success: function (response) {
          if (response.status === "success") {
            toastr.success("Item deleted successfully.");
            //get the current table id and reload it
            tbid = "#" + $(".mytabitem").attr("id") + "-table";
            $(`${tbid}`).DataTable().ajax.reload();
          } else {
            toastr.error(response.message || "Failed to delete the item.");
          }
        },
        error: function () {
          toastr.error("An error occurred. Please try again.");
        },
      });
    }
  });
});
